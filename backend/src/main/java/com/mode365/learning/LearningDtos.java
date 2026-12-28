package com.mode365.learning;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class LearningDtos {
    private LearningDtos() {}

    public record TopicDto(
            UUID id,
            String title,
            String track,
            String explanation,
            String keyConcepts,
            String syntax,
            String codeExamples,
            String notes,
            String resources,
            String difficulty,
            String status,
            LocalDate dateLearned,
            int sortOrder,
            boolean isDefault,
            Instant updatedAt
    ) {
        public static TopicDto from(LearningTopic t) {
            return new TopicDto(
                    t.getId(), t.getTitle(), t.getTrack(),
                    nullToEmpty(t.getExplanation()),
                    nullToEmpty(t.getKeyConcepts()),
                    nullToEmpty(t.getSyntax()),
                    nullToEmpty(t.getCodeExamples()),
                    nullToEmpty(t.getNotes()),
                    nullToEmpty(t.getResources()),
                    t.getDifficulty(), t.getStatus(),
                    t.getDateLearned(), t.getSortOrder(),
                    t.isDefault(), t.getUpdatedAt()
            );
        }
    }

    public record TopicRequest(
            @NotBlank(message = "Topic title is required.")
            @Size(max = 160) String title,
            @Size(max = 60) String track,
            @Size(max = 4000) String explanation,
            @Size(max = 2000) String keyConcepts,
            @Size(max = 2000) String syntax,
            @Size(max = 4000) String codeExamples,
            @Size(max = 3000) String notes,
            @Size(max = 1500) String resources,
            @NotBlank @Pattern(regexp = "BEGINNER|INTERMEDIATE|ADVANCED") String difficulty,
            @Pattern(regexp = "NOT_STARTED|IN_PROGRESS|COMPLETED") String status,
            LocalDate dateLearned
    ) {}

    public record TopicStatusRequest(
            @NotBlank @Pattern(regexp = "NOT_STARTED|IN_PROGRESS|COMPLETED") String status,
            LocalDate dateLearned
    ) {}

    public record TopicSummaryDto(
            int total,
            int completed,
            int inProgress,
            int notStarted,
            long completedToday,
            double completionPercentage
    ) {}

    public record TopicListResponse(
            TopicSummaryDto summary,
            List<TopicDto> topics
    ) {}

    public record SessionDto(
            UUID id,
            UUID topicId,
            String topicTitle,
            LocalDate sessionDate,
            int durationMinutes,
            String sessionType,
            String notes,
            Instant createdAt
    ) {}

    public record SessionRequest(
            UUID topicId,
            @NotNull LocalDate sessionDate,
            @Min(1) @Max(720) int durationMinutes,
            @NotBlank @Pattern(regexp = "STUDY|PRACTICE|PROJECT") String sessionType,
            @Size(max = 1000) String notes
    ) {}

    public record AttemptDto(
            UUID id,
            UUID problemId,
            LocalDate attemptDate,
            String outcome,
            Integer durationMinutes,
            String notes,
            Instant createdAt
    ) {
        public static AttemptDto from(ProblemAttempt a) {
            return new AttemptDto(a.getId(), a.getProblemId(), a.getAttemptDate(), a.getOutcome(),
                    a.getDurationMinutes(), nullToEmpty(a.getNotes()), a.getCreatedAt());
        }
    }

    public record AttemptRequest(
            @NotNull LocalDate attemptDate,
            @NotBlank @Pattern(regexp = "SOLVED|ATTEMPTED|NEED_REVIEW") String outcome,
            @Min(1) @Max(600) Integer durationMinutes,
            @Size(max = 1000) String notes
    ) {}

    public record ProblemDto(
            UUID id,
            String title,
            String platform,
            String customPlatform,
            String topic,
            String difficulty,
            String problemUrl,
            String solutionUrl,
            LocalDate attemptDate,
            boolean solved,
            LocalDate solvedDate,
            String notes,
            long attemptCount,
            Instant updatedAt
    ) {}

    public record ProblemRequest(
            @NotBlank(message = "Problem title is required.")
            @Size(max = 200) String title,
            @NotBlank @Pattern(regexp = "LEETCODE|HACKERRANK|CUSTOM") String platform,
            @Size(max = 60) String customPlatform,
            @NotBlank(message = "Topic is required.")
            @Size(max = 100) String topic,
            @NotBlank @Pattern(regexp = "EASY|MEDIUM|HARD") String difficulty,
            @Size(max = 500) String problemUrl,
            @Size(max = 500) String solutionUrl,
            @NotNull LocalDate attemptDate,
            Boolean solved,
            LocalDate solvedDate,
            @Size(max = 3000) String notes
    ) {}

    public record SolveToggleRequest(
            boolean solved,
            LocalDate solvedDate
    ) {}

    public record BucketStat(String label, int total, int solved) {}

    public record CodingStatsDto(
            int totalProblems,
            int solvedProblems,
            long solvedToday,
            Map<String, Integer> byDifficultyTotal,
            Map<String, Integer> byDifficultySolved,
            List<BucketStat> byTopic,
            List<BucketStat> byPlatform
    ) {}

    public record ProblemListResponse(
            CodingStatsDto stats,
            List<ProblemDto> problems
    ) {}

    private static String nullToEmpty(String s) {
        return s == null ? "" : s;
    }
}
