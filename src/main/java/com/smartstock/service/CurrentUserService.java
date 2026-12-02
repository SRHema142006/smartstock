package com.smartstock.service;

import com.smartstock.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class CurrentUserService {

    private final UserRepository userRepository;

    public CurrentUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    // Returns the user_id of the person who is logged in right now
    public Integer getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            throw new IllegalStateException("No user is logged in");
        }
        return userRepository.findByUsername(auth.getName())
                .map(u -> u.getUserId())
                .orElseThrow(() -> new IllegalStateException("Logged-in user not found in database"));
    }
}