package com.mode365.task;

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
@RequestMapping("/api/tasks")
public class TaskController {
    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping("/categories")
    public ResponseEntity<List<TaskDtos.CategoryDto>> listCategories(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(taskService.listCategories(principal.getId()));
    }

    @PostMapping("/categories")
    public ResponseEntity<TaskDtos.CategoryDto> createCategory(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TaskDtos.CreateCategoryRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taskService.createCategory(principal.getId(), request));
    }

    @DeleteMapping("/categories/{id}")
    public ResponseEntity<Map<String, String>> deleteCategory(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        taskService.deleteCategory(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Category deleted."));
    }

    @GetMapping("/day")
    public ResponseEntity<TaskDtos.DayBundleDto> getDay(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(taskService.getDay(principal.getId(), date));
    }

    @PostMapping
    public ResponseEntity<TaskDtos.TaskDto> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TaskDtos.CreateTaskRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taskService.createTask(principal.getId(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TaskDtos.TaskDto> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody TaskDtos.UpdateTaskRequest request
    ) {
        return ResponseEntity.ok(taskService.updateTask(principal.getId(), id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TaskDtos.TaskDto> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody TaskDtos.UpdateStatusRequest request
    ) {
        return ResponseEntity.ok(taskService.updateStatus(principal.getId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        taskService.deleteTask(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Task deleted."));
    }

    @PostMapping("/{id}/carry-forward")
    public ResponseEntity<TaskDtos.TaskDto> carryForward(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody TaskDtos.CarryForwardRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taskService.carryForward(principal.getId(), id, request.targetDate()));
    }

    @PutMapping("/day/{date}/reorder")
    public ResponseEntity<List<TaskDtos.TaskDto>> reorder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestBody TaskDtos.ReorderRequest request
    ) {
        return ResponseEntity.ok(taskService.reorder(principal.getId(), date, request.taskIds()));
    }

    @PostMapping("/review")
    public ResponseEntity<TaskDtos.DailyReviewDto> saveReview(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TaskDtos.SaveReviewRequest request
    ) {
        return ResponseEntity.ok(taskService.saveReview(principal.getId(), request));
    }

    @GetMapping("/{id}/logs")
    public ResponseEntity<List<TaskDtos.TaskLogDto>> getLogs(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(taskService.getLogs(principal.getId(), id));
    }

    @GetMapping("/report")
    public ResponseEntity<TaskDtos.ReportDto> getReport(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end
    ) {
        return ResponseEntity.ok(taskService.getReport(principal.getId(), start, end));
    }

    @GetMapping("/export")
    public ResponseEntity<List<TaskDtos.TaskDto>> exportAll(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(taskService.getAllForExport(principal.getId()));
    }
}
