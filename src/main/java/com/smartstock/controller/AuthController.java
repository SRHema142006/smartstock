package com.smartstock.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
public class AuthController {

    @GetMapping("/api/me")
    public Map<String, Object> me(Authentication auth) {
        Map<String, Object> result = new LinkedHashMap<>();
        boolean loggedIn = auth != null && auth.isAuthenticated()
                && !"anonymousUser".equals(auth.getPrincipal());
        result.put("authenticated", loggedIn);
        if (loggedIn) {
            result.put("username", auth.getName());
            result.put("role", auth.getAuthorities().iterator().next()
                    .getAuthority().replace("ROLE_", ""));
        }
        return result;
    }
}