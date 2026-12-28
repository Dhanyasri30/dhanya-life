package com.mode365.learning;

import com.mode365.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/java/sessions")
public class JavaSessionController {
    private final JavaLearningService javaService;

    public JavaSessionController(JavaLearningService javaService) {
        this.javaService = javaService;
    }

    @GetMapping
    public ResponseEntity<List<LearningDtos.SessionDto>> list(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(javaService.listSessions(principal.getId()));
    }

    @PostMapping
    public ResponseEntity<LearningDtos.SessionDto> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody LearningDtos.SessionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(javaService.addSession(principal.getId(), request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        javaService.deleteSession(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Session deleted."));
    }
}
