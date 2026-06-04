package com.example.demo.service.imp;

import com.cts.dto.request.CreateDriverAssignmentRequest;
import com.cts.dto.response.DriverAssignmentResponse;
import com.cts.entity.*;
import com.cts.enums.DriverAssignmentStatus;
import com.cts.exception.NotExistException;
import com.cts.repository.*;
import com.cts.service.imp.DriverAssignmentServiceImpl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/*
  USE CASE 1: Driver Assignment
 
  Tests that when a Dispatcher creates a driver assignment:
   - The assignment is saved correctly
   - The assigned Driver receives a SCHEDULING notification
   - If Driver/Vehicle/Route/Dispatcher is not found → NotExistException is thrown
 */
@ExtendWith(MockitoExtension.class)
class DriverAssignmentServiceImplTest {

    @Mock private DriverAssignmentRepository assignmentRepo;
    @Mock private DriverRepository           driverRepo;
    @Mock private VehicleRepository          vehicleRepo;
    @Mock private RouteRepository            routeRepo;
    @Mock private DispatcherRepository       dispatcherRepo;

    @InjectMocks
    private DriverAssignmentServiceImpl service;

    // Test data 
    private User        driverUser;
    private Driver      driver;
    private Vehicle     vehicle;
    private Route       route;
    private Dispatcher  dispatcher;
    private DriverAssignment savedAssignment;
    private CreateDriverAssignmentRequest request;

    @BeforeEach
    void setUp() {
        // Build a User linked to the Driver
        driverUser = User.builder()
                .userID(91L)
                .name("mohanaSubburam")
                .email("mohana@test.com")
                .build();

        driver = Driver.builder()
                .driverId(1L)
                .name("mohanaSubburam")
                .user(driverUser)
                .build();

        vehicle = Vehicle.builder()
                .vehicleId(1L)
                .regNumber("TN7890")
                .build();

        route = new Route();
        route.setRouteId(1);
        route.setRouteName("Chennai Central - Airport meenapakkam");

        dispatcher = Dispatcher.builder()
                .dispatcherId(1L)
                .build();

        savedAssignment = DriverAssignment.builder()
                .assignId(10L)
                .driver(driver)
                .vehicle(vehicle)
                .route(route)
                .assignedBy(dispatcher)
                .status(DriverAssignmentStatus.PENDING)
                .build();

        request = new CreateDriverAssignmentRequest();
        request.setDriverId(1L);
        request.setVehicleId(1L);
        request.setRouteId(1);
        request.setDispatcherId(1L);
    }

    //  Test 1:  assignment created 
    @Test
    @DisplayName("T1: Should create assignment ")
    void shouldCreateAssignment() {

        // Arrange
        when(driverRepo.findById(1L)).thenReturn(Optional.of(driver));
        when(vehicleRepo.findById(1L)).thenReturn(Optional.of(vehicle));
        when(routeRepo.findById(1)).thenReturn(Optional.of(route));
        when(dispatcherRepo.findById(1L)).thenReturn(Optional.of(dispatcher));
        when(assignmentRepo.save(any(DriverAssignment.class))).thenReturn(savedAssignment);

        // Act
        DriverAssignmentResponse response = service.createAssignment(request);

        // Assert — assignment saved
        assertThat(response).isNotNull();
        verify(assignmentRepo, times(1)).save(any(DriverAssignment.class));

       
    }

    // Test 2: Driver not found → NotExistException
    @Test
    @DisplayName("T2: Should throw NotExistException when driver not found")
    void shouldThrowWhenDriverNotFound() {

        when(driverRepo.findById(99L)).thenReturn(Optional.empty());
        request.setDriverId(99L);

        assertThatThrownBy(() -> service.createAssignment(request))
                .isInstanceOf(NotExistException.class)
                .hasMessageContaining("Driver not found");

        // Verify no assignment was saved 
        verify(assignmentRepo, never()).save(any());
      
    }

    // Test 3: Vehicle not found → NotExistException
    @Test
    @DisplayName("T3: Should throw NotExistException when vehicle not found")
    void shouldThrowWhenVehicleNotFound() {

        when(driverRepo.findById(1L)).thenReturn(Optional.of(driver));
        when(vehicleRepo.findById(99L)).thenReturn(Optional.empty());
        request.setVehicleId(99L);

        assertThatThrownBy(() -> service.createAssignment(request))
                .isInstanceOf(NotExistException.class)
                .hasMessageContaining("Vehicle not found");

        verify(assignmentRepo, never()).save(any());
       
    }

    //Test 4: Route not found → NotExistException 
    @Test
    @DisplayName("T4: Should throw NotExistException when route not found")
    void shouldThrowWhenRouteNotFound() {

        when(driverRepo.findById(1L)).thenReturn(Optional.of(driver));
        when(vehicleRepo.findById(1L)).thenReturn(Optional.of(vehicle));
        when(routeRepo.findById(999)).thenReturn(Optional.empty());
        request.setRouteId(999);

        assertThatThrownBy(() -> service.createAssignment(request))
                .isInstanceOf(NotExistException.class)
                .hasMessageContaining("Route not found");

        verify(assignmentRepo, never()).save(any());
    }
}
