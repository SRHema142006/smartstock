package com.smartstock.controller;

import com.smartstock.entity.Role;
import com.smartstock.entity.User;
import com.smartstock.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository repo;
    private final PasswordEncoder encoder;

    public UserController(UserRepository repo, PasswordEncoder encoder) {
        this.repo = repo;
        this.encoder = encoder;
    }

    @GetMapping
    public List<Map<String, Object>> list() {
        List<Map<String, Object>> out = new ArrayList<>();
        for (User u : repo.findAll()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getUserId());
            m.put("username", u.getUsername());
            m.put("fullName", u.getFullName());
            m.put("role", u.getRole().name());
            m.put("active", u.isActive());
            out.add(m);
        }
        return out;
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, String> body) {
        String fullName = body.getOrDefault("fullName", "").trim();
        String username = body.getOrDefault("username", "").trim();
        String password = body.getOrDefault("password", "");

        if (fullName.isEmpty())
            return ResponseEntity.badRequest().body(Map.of("error", "Full name is required."));
        if (username.length() < 3)
            return ResponseEntity.badRequest().body(Map.of("error", "Username must be at least 3 characters."));
        if (password.length() < 6)
            return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 6 characters."));
        if (repo.existsByUsername(username))
            return ResponseEntity.status(409).body(Map.of("error", "That username already exists."));

        User u = new User();
        u.setFullName(fullName);
        u.setUsername(username);
        u.setPasswordHash(encoder.encode(password));
        u.setRole(Role.STAFF);      // always STAFF
        u.setActive(true);
        repo.save(u);

        return ResponseEntity.ok(Map.of("message", "Staff added."));
    }
    @PutMapping("/{id}/active")
    public ResponseEntity<?> setActive(@PathVariable Integer id, @RequestBody Map<String, Boolean> body) {
        User u = repo.findById(id).orElse(null);
        if (u == null)
            return ResponseEntity.status(404).body(Map.of("error", "User not found."));
        if (u.getRole() == Role.ADMIN)
            return ResponseEntity.badRequest().body(Map.of("error", "Admin accounts cannot be deactivated."));
        u.setActive(Boolean.TRUE.equals(body.get("active")));
        repo.save(u);
        return ResponseEntity.ok(Map.of("message", "Updated."));
    }

    @PutMapping("/{id}/password")
    public ResponseEntity<?> resetPassword(@PathVariable Integer id, @RequestBody Map<String, String> body) {
        String pw = body.getOrDefault("password", "");
        if (pw.length() < 6)
            return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 6 characters."));
        User u = repo.findById(id).orElse(null);
        if (u == null)
            return ResponseEntity.status(404).body(Map.of("error", "User not found."));
        u.setPasswordHash(encoder.encode(pw));
        repo.save(u);
        return ResponseEntity.ok(Map.of("message", "Password reset."));
    }
}