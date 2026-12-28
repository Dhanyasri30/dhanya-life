package com.mode365.routine;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class RoutineDtos {
    private RoutineDtos() {}

    public record ActivityDto(
            UUID id,
            UUID templateId,
            String title,
            String description,
            String timeLabel,
            String startTime,
            String endTime,
            int sortOrder,
            boolean enabled,
            boolean reminderEnabled,
            Instant updatedAt
    ) {
        public static ActivityDto from(RoutineActivity a) {
            return new ActivityDto(
                    a.getId(), a.getTemplateId(), a.getTitle(),
                    a.getDescription() == null ? "" : a.getDescription(),
                    a.getTimeLabel(), a.getStartTime(), a.getEndTime(),
                    a.getSortOrder(), a.isEnabled(), a.isReminderEnabled(), a.getUpdatedAt()
            );
        }
    }

    public record TemplateDto(
            UUID id,
            String name,
            String templateType,
            String description,
            boolean active,
            boolean isDefault,
            int sortOrder,
            List<ActivityDto> activities
    ) {}

    public record CreateTemplateRequest(
            @NotBlank(message = "Template name is required.")
            @Size(max = 100) String name,
            @NotBlank
            @Pattern(regexp = "COLLEGE_DAY|SUNDAY|HOLIDAY|CUSTOM", message = "Invalid template type.")
            String templateType,
            @Size(max = 300) String description,
            boolean setActive
    ) {}

    public record UpdateTemplateRequest(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Pattern(regexp = "COLLEGE_DAY|SUNDAY|HOLIDAY|CUSTOM") String templateType,
            @Size(max = 300) String description
    ) {}

    public record ActivityRequest(
            @NotBlank(message = "Activity title is required.")
            @Size(max = 160) String title,
            @Size(max = 500) String description,
            @NotBlank(message = "Time label is required.")
            @Size(max = 64) String timeLabel,
            @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$", message = "Start time must be HH:mm")
            String startTime,
            @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$", message = "End time must be HH:mm")
            String endTime,
            Boolean enabled,
            Boolean reminderEnabled
    ) {}

    public record ReorderRequest(List<UUID> activityIds) {}
}
