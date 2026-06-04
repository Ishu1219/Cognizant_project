package com.example.demo.service.imp;

import com.cts.dto.request.CreatePassengerRequest;
import com.cts.dto.request.UpdatePassengerRequest;
import com.cts.dto.response.PassengerResponse;
import com.cts.entity.Passenger;
import com.cts.entity.User;
import com.cts.enums.AuditAction;
import com.cts.enums.Role;
import com.cts.enums.Sex;
import com.cts.enums.UserStatus;
import com.cts.exception.AlreadyExistException;
import com.cts.exception.NotExistException;
import com.cts.repository.PassengerRepository;
import com.cts.repository.UserRepository;
import com.cts.service.imp.PassengerServiceImpl;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/*
 Functionality 1: Duplicate email check on passenger signup
   TC1 — email already exists → AlreadyExistException, nothing saved
   TC2 — new email → password BCrypt-encoded before saving
 
 Functionality 2: Null-safe partial update (only non-null fields updated)
    TC3 — only name supplied → only name changes, phone stays the same
    TC4 — passenger not found → NotExistException thrown
 */
@ExtendWith(MockitoExtension.class)
class PassengerServiceImplTest {

    @Mock private PassengerRepository passengerRepository;
    @Mock private UserRepository      userRepository;
    @Mock private PasswordEncoder     passwordEncoder;

    @InjectMocks
    private PassengerServiceImpl service;

    // Shared data
    private User      existingUser;
    private Passenger existingPassenger;

    @BeforeEach
    void setUp() {

        existingUser = User.builder()
                .userID(1L)
                .name("Ishwarya Kumar")
                .email("ishwarya@test.com")
                .phone("9876543210")
                .role(Role.PASSENGER)
                .status(UserStatus.USER_REGISTERED)
                .build();

        existingPassenger = Passenger.builder()
                .passengerId(1L)
                .name("Ishwarya Kumar")
                .email("ishwarya@test.com")
                .phone("9876543210")
                .sex(Sex.FEMALE)
                .status(AuditAction.ACTIVE)
                .user(existingUser)
                .build();
    }

    
    // FUNCTIONALITY 1: Duplicate email check
   

    // TC1: email already in DB → AlreadyExistException, no save called
    @Test
    @DisplayName("TC1: Duplicate email → AlreadyExistException, passenger NOT saved")
    void duplicateEmailThrowsException() {

        // Arrange: userRepository already has this email
        CreatePassengerRequest request = CreatePassengerRequest.builder()
                .name("Sri")
                .email("ishwarya@test.com")   // same email as existing user
                .password("pass123")
                .phone("9876543210")
                .sex("FEMALE")
                .build();

        when(userRepository.findByEmail("ishwarya@test.com"))
                .thenReturn(existingUser);     // email found → NOT null

        // Act + Assert
        assertThatThrownBy(() -> service.createPassenger(request))
                .isInstanceOf(AlreadyExistException.class)
                .hasMessageContaining("User already exists with this email");

        // Nothing saved in either table
        verify(userRepository,      never()).save(any());
        verify(passengerRepository, never()).save(any());

        // Password encoder never called either
        verify(passwordEncoder, never()).encode(any());
    }

    // TC2: new email → password is BCrypt-encoded before saving
    @Test
    @DisplayName("TC2: New email → password BCrypt-encoded, both User and Passenger saved")
    void newEmailEncodesPasswordAndSavesBoth() {

        // Arrange: email not found in DB
        CreatePassengerRequest request = CreatePassengerRequest.builder()
                .name("Sri Passenger")
                .email("sri@test.com")        // new email
                .password("plaintext123")
                .phone("9123456789")
                .sex("MALE")
                .build();

        when(userRepository.findByEmail("sri@test.com")).thenReturn(null);
        when(passwordEncoder.encode("plaintext123")).thenReturn("$2a$BCrypt$hashed");

        User savedUser = User.builder()
                .userID(2L)
                .name("Sri Passenger")
                .email("sri@test.com")
                .role(Role.PASSENGER)
                .status(UserStatus.USER_REGISTERED)
                .build();

        Passenger savedPassenger = Passenger.builder()
                .passengerId(2L)
                .name("Sri Passenger")
                .email("sri@test.com")
                .phone("9123456789")
                .sex(Sex.MALE)
                .status(AuditAction.ACTIVE)
                .user(savedUser)
                .build();

        when(userRepository.save(any(User.class))).thenReturn(savedUser);
        when(passengerRepository.save(any(Passenger.class))).thenReturn(savedPassenger);

        // Act
        PassengerResponse response = service.createPassenger(request);

        // Assert: encoder called with the raw password
        verify(passwordEncoder, times(1)).encode("plaintext123");

        // Assert: user saved with BCrypt hash, not plain text
        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        assertThat(userCaptor.getValue().getPassword()).isEqualTo("$2a$BCrypt$hashed");
        assertThat(userCaptor.getValue().getPassword()).doesNotContain("plaintext123");

        // Assert: response built correctly
        assertThat(response.getPassengerId()).isEqualTo(2L);
        assertThat(response.getEmail()).isEqualTo("sri@test.com");
    }

    
    // FUNCTIONALITY 2: Null-safe partial update
   

    // TC3: only name in request → only name updated, phone untouched
    @Test
    @DisplayName("TC3: Partial update — only name supplied → phone stays unchanged")
    void partialUpdateOnlyChangesSuppliedFields() {

        // Arrange: only name is set, everything else null
        UpdatePassengerRequest request = UpdatePassengerRequest.builder()
                .name("Ishwarya Kumar Updated")   // only this field
                .phone(null)                       // null → should NOT overwrite
                .email(null)
                .password(null)
                .sex(null)
                .status(null)
                .build();

        when(passengerRepository.findById(1L)).thenReturn(Optional.of(existingPassenger));
        when(passengerRepository.save(any(Passenger.class))).thenReturn(existingPassenger);
        when(userRepository.save(any(User.class))).thenReturn(existingUser);

        // Act
        service.updatePassenger(1L, request);

        // Capture what was saved to the DB
        ArgumentCaptor<Passenger> passengerCaptor =
                ArgumentCaptor.forClass(Passenger.class);
        verify(passengerRepository).save(passengerCaptor.capture());

        Passenger saved = passengerCaptor.getValue();

        // Assert: name updated
        assertThat(saved.getName()).isEqualTo("Ishwarya Kumar Updated");

        // Assert: phone NOT overwritten — still the original value
        assertThat(saved.getPhone()).isEqualTo("9876543210");

        // Assert: sex NOT overwritten
        assertThat(saved.getSex()).isEqualTo(Sex.FEMALE);

        // Assert: status NOT overwritten
        assertThat(saved.getStatus()).isEqualTo(AuditAction.ACTIVE);
    }

    // TC4: passenger not found → NotExistException
    @Test
    @DisplayName("TC4: Update with unknown id → NotExistException, nothing saved")
    void updateThrowsWhenPassengerNotFound() {

        // Arrange
        when(passengerRepository.findById(999L)).thenReturn(Optional.empty());

        UpdatePassengerRequest request = UpdatePassengerRequest.builder()
                .name("Ghost")
                .build();

        // Act + Assert
        assertThatThrownBy(() -> service.updatePassenger(999L, request))
                .isInstanceOf(NotExistException.class)
                .hasMessageContaining("Passenger not found");

        // Nothing saved
        verify(passengerRepository, never()).save(any());
        verify(userRepository,      never()).save(any());
    }
}