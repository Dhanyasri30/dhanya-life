package com.mode365.common;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {
    private final JdbcTemplate jdbcTemplate;
    private final String activeProfile;

    public HealthController(
            JdbcTemplate jdbcTemplate,
            @Value("${spring.profiles.active:dev}") String activeProfile
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.activeProfile = activeProfile;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> health() {
        String dbStatus = "UP";
        try {
            jdbcTemplate.queryForObject("SELECT 1", Integer.class);
        } catch (Exception e) {
            dbStatus = "DOWN";
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("application", "365 MODE");
        body.put("phase", "Phase 1 - Foundation");
        body.put("status", "UP".equals(dbStatus) ? "UP" : "DEGRADED");
        body.put("database", dbStatus);
        body.put("profile", activeProfile);
        body.put("timestamp", Instant.now().toString());
        return ResponseEntity.ok(body);
    }
}
