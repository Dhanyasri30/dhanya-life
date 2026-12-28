package com.mode365.personal;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class PersonalDtos {
    private PersonalDtos() {}

    // Calendar
    public record EventRequest(
            @NotBlank @Size(max = 160) String title,
            @Size(max = 600) String description,
            @NotNull LocalDate eventDate,
            @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$") String startTime,
            @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$") String endTime,
            @NotBlank @Pattern(regexp = "EVENT|MILESTONE|LEARNING_SESSION") String eventType,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String colorHex
    ) {}
    public record CalendarItemDto(
            UUID id,
            String source, // CUSTOM | TASK | GOAL
            String title,
            String description,
            LocalDate date,
            String startTime,
            String endTime,
            String itemType,
            String colorHex,
            boolean editable
    ) {}

    // Goals
    public record MilestoneRequest(@NotBlank @Size(max = 160) String title, LocalDate targetDate) {}
    public record MilestoneDto(UUID id, UUID goalId, String title, LocalDate targetDate, boolean completed, Instant completedAt) {
        public static MilestoneDto from(GoalMilestone m) {
            return new MilestoneDto(m.getId(), m.getGoalId(), m.getTitle(), m.getTargetDate(), m.isCompleted(), m.getCompletedAt());
        }
    }
    public record GoalRequest(
            @NotBlank @Size(max = 160) String title,
            @Size(max = 1000) String description,
            LocalDate targetDate,
            @Pattern(regexp = "ACTIVE|COMPLETED") String status,
            @Min(0) @Max(100) Integer progressPct
    ) {}
    public record GoalDto(
            UUID id, String title, String description, LocalDate targetDate,
            String status, int progressPct, Instant completedAt, List<MilestoneDto> milestones
    ) {}

    // Habits
    public record HabitRequest(
            @NotBlank @Size(max = 120) String title,
            @Size(max = 400) String description,
            @NotBlank @Pattern(regexp = "DAILY|WEEKLY") String frequency,
            @Min(1) @Max(7) int targetPerPeriod,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String colorHex
    ) {}
    public record HabitToggleRequest(@NotNull LocalDate logDate, boolean completed, @Size(max = 300) String notes) {}
    public record HabitDto(
            UUID id, String title, String description, String frequency,
            int targetPerPeriod, boolean active, String colorHex,
            List<LocalDate> completedDatesLast14, int completedLast14Count
    ) {}

    // Journal
    public record JournalRequest(
            @NotNull LocalDate entryDate,
            @NotBlank @Size(max = 180) String title,
            @NotBlank @Size(max = 8000) String content,
            @Size(max = 16) String mood,
            @Size(max = 300) String tagsCsv
    ) {}
    public record JournalDto(
            UUID id, LocalDate entryDate, String title, String content,
            String mood, String tagsCsv, Instant createdAt, Instant updatedAt
    ) {
        public static JournalDto from(JournalEntry j) {
            return new JournalDto(j.getId(), j.getEntryDate(), j.getTitle(), j.getContent(),
                    nz(j.getMood()), nz(j.getTagsCsv()), j.getCreatedAt(), j.getUpdatedAt());
        }
    }

    private static String nz(String s) { return s == null ? "" : s; }
}
