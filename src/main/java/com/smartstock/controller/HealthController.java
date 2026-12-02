package com.smartstock.controller;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

    private final JdbcTemplate jdbcTemplate;

    public HealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/api/health")
    public String health() {
        try {
            String db = jdbcTemplate.queryForObject("SELECT DATABASE()", String.class);
            return "Connected to MySQL database: " + db;
        } catch (Exception e) {
            return "Database connection failed: " + e.getMessage();
        }
    }
}