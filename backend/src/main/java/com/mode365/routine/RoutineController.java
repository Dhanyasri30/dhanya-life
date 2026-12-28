package com.mode365.routine;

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
@RequestMapping("/api/routines")
public class RoutineController {
    private final RoutineService routineService;

    public RoutineController(RoutineService routineService) {
        this.routineService = routineService;
    }

    @GetMapping("/templates")
    public ResponseEntity<List<RoutineDtos.TemplateDto>> listTemplates(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(routineService.listTemplates(principal.getId()));
    }

    @GetMapping("/active")
    public ResponseEntity<RoutineDtos.TemplateDto> getActive(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(routineService.getActiveTemplate(principal.getId()));
    }

    @PostMapping("/templates")
    public ResponseEntity<RoutineDtos.TemplateDto> createTemplate(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody RoutineDtos.CreateTemplateRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(routineService.createTemplate(principal.getId(), request));
    }

    @PutMapping("/templates/{id}")
    public ResponseEntity<RoutineDtos.TemplateDto> updateTemplate(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody RoutineDtos.UpdateTemplateRequest request
    ) {
        return ResponseEntity.ok(routineService.updateTemplate(principal.getId(), id, request));
    }

    @PostMapping("/templates/{id}/activate")
    public ResponseEntity<RoutineDtos.TemplateDto> activateTemplate(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(routineService.activateTemplate(principal.getId(), id));
    }

    @DeleteMapping("/templates/{id}")
    public ResponseEntity<Map<String, String>> deleteTemplate(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        routineService.deleteTemplate(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Template deleted."));
    }

    @PostMapping("/templates/{id}/activities")
    public ResponseEntity<RoutineDtos.ActivityDto> addActivity(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody RoutineDtos.ActivityRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(routineService.addActivity(principal.getId(), id, request));
    }

    @PutMapping("/activities/{activityId}")
    public ResponseEntity<RoutineDtos.ActivityDto> updateActivity(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID activityId,
            @Valid @RequestBody RoutineDtos.ActivityRequest request
    ) {
        return ResponseEntity.ok(routineService.updateActivity(principal.getId(), activityId, request));
    }

    @DeleteMapping("/activities/{activityId}")
    public ResponseEntity<Map<String, String>> deleteActivity(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID activityId
    ) {
        routineService.deleteActivity(principal.getId(), activityId);
        return ResponseEntity.ok(Map.of("message", "Activity deleted."));
    }

    @PutMapping("/templates/{id}/reorder")
    public ResponseEntity<List<RoutineDtos.ActivityDto>> reorder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody RoutineDtos.ReorderRequest request
    ) {
        return ResponseEntity.ok(routineService.reorderActivities(principal.getId(), id, request.activityIds()));
    }
}
