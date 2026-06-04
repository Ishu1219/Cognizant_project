package com.cts.repository;

import com.cts.entity.User;
import com.cts.enums.Role;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserRepository extends JpaRepository<User, Long> {

    User findByEmail(String email);

    void deleteByEmail(String email);
    
    List<User> findByRole(Role role);
}
