package com.mode365.health;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class HealthDtos {
    private HealthDtos() {}

    // Water
    public record WaterRequest(
            @NotNull LocalDate logDate,
            @Min(1) @Max(10000) int amountMl,
            @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$") String loggedTime,
            @Size(max = 250) String notes
    ) {}
    public record WaterDto(UUID id, LocalDate logDate, int amountMl, String loggedTime, String notes, Instant createdAt) {
        public static WaterDto from(WaterLog w) {
            return new WaterDto(w.getId(), w.getLogDate(), w.getAmountMl(), w.getLoggedTime(), nz(w.getNotes()), w.getCreatedAt());
        }
    }
    public record DailyWaterPoint(LocalDate date, int totalMl) {}
    public record WaterDayResponse(LocalDate date, int targetMl, int totalMl, int remainingMl, List<WaterDto> logs, List<DailyWaterPoint> trend) {}

    // Fitness
    public record FitnessRequest(
            @NotNull LocalDate logDate,
            @Min(0) @Max(200000) int steps,
            @Min(0) @Max(1440) int walkingMinutes,
            @NotBlank @Size(max = 100) String exerciseType,
            @Min(0) @Max(1440) int durationMinutes,
            @Size(max = 500) String notes
    ) {}
    public record FitnessDto(UUID id, LocalDate logDate, int steps, int walkingMinutes, String exerciseType, int durationMinutes, String notes, Instant createdAt) {
        public static FitnessDto from(FitnessLog f) {
            return new FitnessDto(f.getId(), f.getLogDate(), f.getSteps(), f.getWalkingMinutes(), f.getExerciseType(), f.getDurationMinutes(), nz(f.getNotes()), f.getCreatedAt());
        }
    }

    // Sleep
    public record SleepRequest(
            @NotNull LocalDate sleepDate,
            @NotBlank @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$") String bedtime,
            @NotBlank @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$") String wakeTime,
            @NotBlank @Pattern(regexp = "EXCELLENT|GOOD|FAIR|POOR") String quality,
            @Size(max = 500) String notes
    ) {}
    public record SleepDto(UUID id, LocalDate sleepDate, String bedtime, String wakeTime, BigDecimal durationHours, String quality, String notes, Instant createdAt) {
        public static SleepDto from(SleepLog s) {
            return new SleepDto(s.getId(), s.getSleepDate(), s.getBedtime(), s.getWakeTime(), s.getDurationHours(), s.getQuality(), nz(s.getNotes()), s.getCreatedAt());
        }
    }

    // Weight
    public record WeightRequest(
            @NotNull LocalDate logDate,
            @NotNull @DecimalMin("20.00") @DecimalMax("350.00") BigDecimal weightKg,
            @Size(max = 300) String notes
    ) {}
    public record WeightDto(UUID id, LocalDate logDate, BigDecimal weightKg, String notes, Instant createdAt) {
        public static WeightDto from(WeightLog w) {
            return new WeightDto(w.getId(), w.getLogDate(), w.getWeightKg(), nz(w.getNotes()), w.getCreatedAt());
        }
    }
    public record WeightSummaryResponse(
            BigDecimal currentWeightKg,
            BigDecimal previousWeightKg,
            BigDecimal deltaKg,
            BigDecimal targetWeightKg,
            List<WeightDto> history
    ) {}

    // Nutrition
    public record MealRequest(
            @NotNull LocalDate logDate,
            @NotBlank @Pattern(regexp = "BREAKFAST|LUNCH|DINNER|SNACK") String mealType,
            @NotBlank @Size(max = 500) String description,
            @Min(0) @Max(10000) Integer calories,
            @Size(max = 300) String notes
    ) {}
    public record MealDto(UUID id, LocalDate logDate, String mealType, String description, Integer calories, String notes, Instant createdAt) {
        public static MealDto from(MealLog m) {
            return new MealDto(m.getId(), m.getLogDate(), m.getMealType(), m.getDescription(), m.getCalories(), nz(m.getNotes()), m.getCreatedAt());
        }
    }

    // Mood
    public record MoodRequest(
            @NotNull LocalDate logDate,
            @NotBlank @Pattern(regexp = "GREAT|GOOD|OKAY|TIRED|STRESSED|LOW") String mood,
            @Size(max = 500) String notes
    ) {}
    public record MoodDto(UUID id, LocalDate logDate, String mood, String notes, Instant updatedAt) {
        public static MoodDto from(MoodLog m) {
            return new MoodDto(m.getId(), m.getLogDate(), m.getMood(), nz(m.getNotes()), m.getUpdatedAt());
        }
    }

    private static String nz(String s) { return s == null ? "" : s; }
}
