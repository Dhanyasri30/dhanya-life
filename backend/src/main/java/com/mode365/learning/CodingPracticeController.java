package com.mode365.learning;

import com.mode365.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/coding/problems")
public class CodingPracticeController {
    private final CodingPracticeService codingService;

    public CodingPracticeController(CodingPracticeService codingService) {
        this.codingService = codingService;
    }

    @GetMapping
    public ResponseEntity<LearningDtos.ProblemListResponse> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ResponseEntity.ok(codingService.listProblems(principal.getId(), today != null ? today : LocalDate.now()));
    }

    @PostMapping
    public ResponseEntity<LearningDtos.ProblemDto> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody LearningDtos.ProblemRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(codingService.create(principal.getId(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<LearningDtos.ProblemDto> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody LearningDtos.ProblemRequest request
    ) {
        return ResponseEntity.ok(codingService.update(principal.getId(), id, request));
    }

    @PatchMapping("/{id}/solve")
    public ResponseEntity<LearningDtos.ProblemDto> toggleSolved(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody LearningDtos.SolveToggleRequest request
    ) {
        return ResponseEntity.ok(codingService.toggleSolved(principal.getId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        codingService.delete(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Problem deleted."));
    }

    @GetMapping("/{id}/attempts")
    public ResponseEntity<List<LearningDtos.AttemptDto>> attempts(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(codingService.listAttempts(principal.getId(), id));
    }

    @PostMapping("/{id}/attempts")
    public ResponseEntity<LearningDtos.AttemptDto> addAttempt(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody LearningDtos.AttemptRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(codingService.addAttempt(principal.getId(), id, request));
    }
}
