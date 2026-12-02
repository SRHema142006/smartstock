package com.smartstock.config;

import com.smartstock.entity.Role;
import com.smartstock.entity.User;
import com.smartstock.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seed("admin", "admin123", "Shop Admin", Role.ADMIN);
        seed("staff", "staff123", "Shop Staff", Role.STAFF);
    }

    private void seed(String username, String rawPassword, String fullName, Role role) {
        User u = userRepository.findByUsername(username).orElse(null);

        if (u == null) {
            u = new User();
            u.setUsername(username);
            u.setFullName(fullName);
            u.setRole(role);
            u.setPasswordHash(passwordEncoder.encode(rawPassword));
            userRepository.save(u);
            System.out.println("Created user: " + username);
        } else if (u.getPasswordHash() == null || !u.getPasswordHash().startsWith("$2")) {
            u.setPasswordHash(passwordEncoder.encode(rawPassword));
            userRepository.save(u);
            System.out.println("Re-hashed password for existing user: " + username);
        }
    }
}