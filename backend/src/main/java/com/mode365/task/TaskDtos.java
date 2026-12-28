package com.mode365.task;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class TaskDtos {
    private TaskDtos() {}

    public record CategoryDto(UUID id, String name, String colorHex, int sortOrder, boolean isDefault) {
        public static CategoryDto from(TaskCategory c) {
            return new CategoryDto(c.getId(), c.getName(), c.getColorHex(), c.getSortOrder(), c.isDefault());
        }
    }

    public record CreateCategoryRequest(
            @NotBlank(message = "Category name is required.")
            @Size(max = 60) String name,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Color must be a 6-digit hex code")
            String colorHex
    ) {}

    public record TaskDto(
            UUID id,
            UUID categoryId,
            String categoryName,
            String categoryColor,
            String title,
            String description,
            LocalDate taskDate,
            String priority,
            String status,
            String startTime,
            String deadlineTime,
            int sortOrder,
            UUID carriedFromTaskId,
            LocalDate carriedToDate,
            Instant completedAt,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record TaskLogDto(
            UUID id,
            String action,
            String oldStatus,
            String newStatus,
            String details,
            Instant createdAt
    ) {
        public static TaskLogDto from(TaskLog l) {
            return new TaskLogDto(l.getId(), l.getAction(), l.getOldStatus(), l.getNewStatus(), l.getDetails(), l.getCreatedAt());
        }
    }

    public record CreateTaskRequest(
            @NotBlank(message = "Task title is required.")
            @Size(max = 200) String title,
            @Size(max = 1000) String description,
            @NotNull(message = "Task date is required.")
            LocalDate taskDate,
            @NotBlank
            @Pattern(regexp = "LOW|MEDIUM|HIGH|URGENT", message = "Priority must be LOW, MEDIUM, HIGH, or URGENT")
            String priority,
            UUID categoryId,
            @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$", message = "Start time must be HH:mm")
            String startTime,
            @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$", message = "Deadline must be HH:mm")
            String deadlineTime
    ) {}

    public record UpdateTaskRequest(
            @NotBlank(message = "Task title is required.")
            @Size(max = 200) String title,
            @Size(max = 1000) String description,
            @NotNull LocalDate taskDate,
            @NotBlank @Pattern(regexp = "LOW|MEDIUM|HIGH|URGENT") String priority,
            UUID categoryId,
            @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$") String startTime,
            @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$") String deadlineTime
    ) {}

    public record UpdateStatusRequest(
            @NotBlank
            @Pattern(regexp = "PENDING|COMPLETED|NOT_COMPLETED", message = "Status must be PENDING, COMPLETED, or NOT_COMPLETED")
            String status,
            @Size(max = 300) String note
    ) {}

    public record CarryForwardRequest(
            @NotNull(message = "Target date is required.")
            LocalDate targetDate
    ) {}

    public record ReorderRequest(List<UUID> taskIds) {}

    public record TaskSummaryDto(
            int total,
            int completed,
            int pending,
            int notCompleted,
            double completionPercentage
    ) {
        public static TaskSummaryDto fromTasks(List<Task> tasks) {
            int total = tasks.size();
            int completed = 0;
            int pending = 0;
            int notCompleted = 0;
            for (Task t : tasks) {
                switch (t.getStatus()) {
                    case "COMPLETED" -> completed++;
                    case "NOT_COMPLETED" -> notCompleted++;
                    default -> pending++;
                }
            }
            double pct = total == 0 ? 0.0 : Math.round((completed * 1000.0) / total) / 10.0;
            return new TaskSummaryDto(total, completed, pending, notCompleted, pct);
        }
    }

    public record DailyReviewDto(
            LocalDate planDate,
            String reviewNote,
            boolean reviewCompleted,
            Instant reviewedAt,
            TaskSummaryDto summary,
            List<TaskDto> tasks
    ) {}

    public record SaveReviewRequest(
            @NotNull LocalDate planDate,
            @Size(max = 1500) String reviewNote,
            boolean markCompleted
    ) {}

    public record DayBundleDto(
            LocalDate date,
            TaskSummaryDto summary,
            DailyReviewDto review,
            List<TaskDto> tasks
    ) {}

    public record PeriodBucketDto(
            LocalDate date,
            int total,
            int completed,
            int pending,
            int notCompleted,
            double completionPercentage
    ) {}

    public record ReportDto(
            LocalDate startDate,
            LocalDate endDate,
            TaskSummaryDto overall,
            List<PeriodBucketDto> dailyBreakdown
    ) {}
}
