package com.mode365.learning;

import com.mode365.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/java/topics")
public class JavaTopicController {
    private final JavaLearningService javaService;

    public JavaTopicController(JavaLearningService javaService) {
        this.javaService = javaService;
    }

    @GetMapping
    public ResponseEntity<LearningDtos.TopicListResponse> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ResponseEntity.ok(javaService.listTopics(principal.getId(), today != null ? today : LocalDate.now()));
    }

    @PostMapping
    public ResponseEntity<LearningDtos.TopicDto> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody LearningDtos.TopicRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(javaService.createTopic(principal.getId(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<LearningDtos.TopicDto> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody LearningDtos.TopicRequest request
    ) {
        return ResponseEntity.ok(javaService.updateTopic(principal.getId(), id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<LearningDtos.TopicDto> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody LearningDtos.TopicStatusRequest request
    ) {
        return ResponseEntity.ok(javaService.updateStatus(principal.getId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        javaService.deleteTopic(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Topic deleted."));
    }
}
