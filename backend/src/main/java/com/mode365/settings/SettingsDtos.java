package com.mode365.settings;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class SettingsDtos {
    private SettingsDtos() {}

    public record ThemeDto(
            @NotBlank @Pattern(regexp = "DARK|LIGHT|SYSTEM", message = "Appearance mode must be DARK, LIGHT, or SYSTEM")
            String appearanceMode,
            @NotBlank @Size(max = 40)
            String accentPalette,
            @NotBlank @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Custom accent color must be a valid 6-digit hex code")
            String customAccentHex,
            @NotBlank @Size(max = 32)
            String sidebarStyle,
            @NotBlank @Size(max = 32)
            String backgroundStyle,
            @NotBlank @Size(max = 32)
            String cardStyle,
            @NotBlank @Size(max = 32)
            String borderStyle,
            @NotBlank @Pattern(regexp = "comfortable|compact", message = "Invalid interface density")
            String interfaceDensity,
            boolean sidebarCollapsed,
            boolean reducedMotion,
            @Size(max = 40) String selectedTheme,
            @Size(max = 40) String interfaceStyle,
            @Size(max = 4000) String customThemeConfig,
            UUID defaultThemeId
    ) {
        public static ThemeDto from(UserSettings s) {
            return new ThemeDto(
                    s.getAppearanceMode(),
                    s.getAccentPalette(),
                    s.getCustomAccentHex(),
                    s.getSidebarStyle(),
                    s.getBackgroundStyle(),
                    s.getCardStyle(),
                    s.getBorderStyle(),
                    s.getInterfaceDensity(),
                    s.isSidebarCollapsed(),
                    s.isReducedMotion(),
                    s.getSelectedTheme(),
                    s.getInterfaceStyle(),
                    s.getCustomThemeConfig(),
                    s.getDefaultThemeId()
            );
        }
    }

    public record GeneralSettingsDto(
            @NotBlank @Size(max = 64) String timeZone,
            @NotBlank @Pattern(regexp = "DD/MM/YYYY|MM/DD/YYYY|YYYY-MM-DD") String dateFormat,
            @NotBlank @Pattern(regexp = "12H|24H") String timeFormat,
            @NotBlank @Pattern(regexp = "INR|USD|EUR|GBP") String currencyCode,
            @NotBlank @Size(max = 8) String currencySymbol
    ) {}

    public record TargetsDto(
            @Min(250) @Max(20000) int waterTargetMl,
            @Min(1) @Max(20) int javaTopicDailyTarget,
            @Min(1) @Max(50) int codingProblemDailyTarget,
            @NotNull @DecimalMin("0.00") @DecimalMax("10000000.00") BigDecimal monthlySavingsTarget,
            @NotNull @DecimalMin("0.00") @DecimalMax("100000000.00") BigDecimal annualSavingsTarget,
            @Min(500) @Max(100000) int dailyStepsTarget,
            @Min(5) @Max(480) int dailyExerciseMinutes,
            @NotNull @DecimalMin("3.00") @DecimalMax("14.00") BigDecimal sleepTargetHours,
            @DecimalMin("20.00") @DecimalMax("350.00") BigDecimal targetWeightKg
    ) {}

    public record RulesDto(
            @NotBlank @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Time must be HH:mm") String nightlyReviewTime,
            @Size(max = 64) String restDaysCsv,
            @Min(0) @Max(10) int graceDaysPerMonth,
            @Min(0) @Max(500) int starsPerTask,
            @Min(0) @Max(500) int starsPerJavaPair,
            @Min(0) @Max(500) int starsPerCodingPair,
            @Min(0) @Max(500) int starsPerDailyReview,
            @Min(0) @Max(500) int starsPerHealthTarget,
            @Min(0) @Max(500) int starsAllTasksBonus,
            @Min(0) @Max(1000) int starsMonthlySavings,
            @Min(10) @Max(10000) int xpLevelMultiplier
    ) {}

    public record NotificationsDto(
            boolean routineReminders,
            boolean waterReminders,
            boolean nightlyReviewReminder,
            boolean learningReminders,
            boolean savingsReminders,
            boolean streakAlerts,
            boolean dailyQuoteAlert,
            boolean emailDigest,
            @NotBlank @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Time must be HH:mm") String quietHoursStart,
            @NotBlank @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Time must be HH:mm") String quietHoursEnd
    ) {
        public static NotificationsDto from(NotificationPreferences n) {
            return new NotificationsDto(
                    n.isRoutineReminders(),
                    n.isWaterReminders(),
                    n.isNightlyReviewReminder(),
                    n.isLearningReminders(),
                    n.isSavingsReminders(),
                    n.isStreakAlerts(),
                    n.isDailyQuoteAlert(),
                    n.isEmailDigest(),
                    n.getQuietHoursStart(),
                    n.getQuietHoursEnd()
            );
        }
    }

    public record SettingsResponse(
            GeneralSettingsDto general,
            ThemeDto theme,
            TargetsDto targets,
            RulesDto rules,
            NotificationsDto notifications,
            Instant updatedAt
    ) {}

    public record UpdateSettingsRequest(
            @Valid GeneralSettingsDto general,
            @Valid ThemeDto theme,
            @Valid TargetsDto targets,
            @Valid RulesDto rules,
            @Valid NotificationsDto notifications
    ) {}
}
