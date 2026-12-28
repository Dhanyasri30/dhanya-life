package com.mode365.settings;

import com.mode365.user.User;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_settings")
public class UserSettings {
    @Id
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    // General Settings
    @Column(name = "time_zone", nullable = false, length = 64)
    private String timeZone = "Asia/Kolkata";

    @Column(name = "date_format", nullable = false, length = 32)
    private String dateFormat = "DD/MM/YYYY";

    @Column(name = "time_format", nullable = false, length = 16)
    private String timeFormat = "12H";

    @Column(name = "currency_code", nullable = false, length = 8)
    private String currencyCode = "INR";

    @Column(name = "currency_symbol", nullable = false, length = 8)
    private String currencySymbol = "₹";

    // Theme Settings
    @Column(name = "appearance_mode", nullable = false, length = 16)
    private String appearanceMode = "DARK";

    @Column(name = "accent_palette", nullable = false, length = 32)
    private String accentPalette = "electric-blue";

    @Column(name = "custom_accent_hex", nullable = false, length = 16)
    private String customAccentHex = "#3B82F6";

    @Column(name = "sidebar_style", nullable = false, length = 24)
    private String sidebarStyle = "default";

    @Column(name = "background_style", nullable = false, length = 24)
    private String backgroundStyle = "subtle-mesh";

    @Column(name = "card_style", nullable = false, length = 24)
    private String cardStyle = "elevated";

    @Column(name = "border_style", nullable = false, length = 24)
    private String borderStyle = "subtle";

    @Column(name = "interface_density", nullable = false, length = 24)
    private String interfaceDensity = "comfortable";

    @Column(name = "sidebar_collapsed", nullable = false)
    private boolean sidebarCollapsed = false;

    @Column(name = "reduced_motion", nullable = false)
    private boolean reducedMotion = false;

    @Column(name = "selected_theme", nullable = false, length = 40)
    private String selectedTheme = "ocean-blue";

    @Column(name = "interface_style", nullable = false, length = 40)
    private String interfaceStyle = "minimal";

    @Column(name = "custom_theme_config", columnDefinition = "TEXT")
    private String customThemeConfig;

    @Column(name = "default_theme_id")
    private UUID defaultThemeId;

    // Personal Targets
    @Column(name = "water_target_ml", nullable = false)
    private int waterTargetMl = 4000;

    @Column(name = "java_topic_daily_target", nullable = false)
    private int javaTopicDailyTarget = 2;

    @Column(name = "coding_problem_daily_target", nullable = false)
    private int codingProblemDailyTarget = 2;

    @Column(name = "monthly_savings_target", nullable = false, precision = 12, scale = 2)
    private BigDecimal monthlySavingsTarget = new BigDecimal("500.00");

    @Column(name = "annual_savings_target", nullable = false, precision = 12, scale = 2)
    private BigDecimal annualSavingsTarget = new BigDecimal("6000.00");

    @Column(name = "daily_steps_target", nullable = false)
    private int dailyStepsTarget = 8000;

    @Column(name = "daily_exercise_minutes", nullable = false)
    private int dailyExerciseMinutes = 30;

    @Column(name = "sleep_target_hours", nullable = false, precision = 4, scale = 2)
    private BigDecimal sleepTargetHours = new BigDecimal("7.75");

    @Column(name = "target_weight_kg", precision = 5, scale = 2)
    private BigDecimal targetWeightKg;

    // Routine & Reward Rules
    @Column(name = "nightly_review_time", nullable = false, length = 8)
    private String nightlyReviewTime = "21:40";

    @Column(name = "rest_days_csv", nullable = false, length = 64)
    private String restDaysCsv = "";

    @Column(name = "grace_days_per_month", nullable = false)
    private int graceDaysPerMonth = 2;

    @Column(name = "stars_per_task", nullable = false)
    private int starsPerTask = 5;

    @Column(name = "stars_per_java_pair", nullable = false)
    private int starsPerJavaPair = 10;

    @Column(name = "stars_per_coding_pair", nullable = false)
    private int starsPerCodingPair = 10;

    @Column(name = "stars_per_daily_review", nullable = false)
    private int starsPerDailyReview = 5;

    @Column(name = "stars_per_health_target", nullable = false)
    private int starsPerHealthTarget = 5;

    @Column(name = "stars_all_tasks_bonus", nullable = false)
    private int starsAllTasksBonus = 10;

    @Column(name = "stars_monthly_savings", nullable = false)
    private int starsMonthlySavings = 20;

    @Column(name = "xp_level_multiplier", nullable = false)
    private int xpLevelMultiplier = 100;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    public void onCreate() {
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getTimeZone() { return timeZone; }
    public void setTimeZone(String timeZone) { this.timeZone = timeZone; }
    public String getDateFormat() { return dateFormat; }
    public void setDateFormat(String dateFormat) { this.dateFormat = dateFormat; }
    public String getTimeFormat() { return timeFormat; }
    public void setTimeFormat(String timeFormat) { this.timeFormat = timeFormat; }
    public String getCurrencyCode() { return currencyCode; }
    public void setCurrencyCode(String currencyCode) { this.currencyCode = currencyCode; }
    public String getCurrencySymbol() { return currencySymbol; }
    public void setCurrencySymbol(String currencySymbol) { this.currencySymbol = currencySymbol; }

    public String getAppearanceMode() { return appearanceMode; }
    public void setAppearanceMode(String appearanceMode) { this.appearanceMode = appearanceMode; }
    public String getAccentPalette() { return accentPalette; }
    public void setAccentPalette(String accentPalette) { this.accentPalette = accentPalette; }
    public String getCustomAccentHex() { return customAccentHex; }
    public void setCustomAccentHex(String customAccentHex) { this.customAccentHex = customAccentHex; }
    public String getSidebarStyle() { return sidebarStyle; }
    public void setSidebarStyle(String sidebarStyle) { this.sidebarStyle = sidebarStyle; }
    public String getBackgroundStyle() { return backgroundStyle; }
    public void setBackgroundStyle(String backgroundStyle) { this.backgroundStyle = backgroundStyle; }
    public String getCardStyle() { return cardStyle; }
    public void setCardStyle(String cardStyle) { this.cardStyle = cardStyle; }
    public String getBorderStyle() { return borderStyle; }
    public void setBorderStyle(String borderStyle) { this.borderStyle = borderStyle; }
    public String getInterfaceDensity() { return interfaceDensity; }
    public void setInterfaceDensity(String interfaceDensity) { this.interfaceDensity = interfaceDensity; }
    public boolean isSidebarCollapsed() { return sidebarCollapsed; }
    public void setSidebarCollapsed(boolean sidebarCollapsed) { this.sidebarCollapsed = sidebarCollapsed; }
    public boolean isReducedMotion() { return reducedMotion; }
    public void setReducedMotion(boolean reducedMotion) { this.reducedMotion = reducedMotion; }
    public String getSelectedTheme() { return selectedTheme; }
    public void setSelectedTheme(String selectedTheme) { this.selectedTheme = selectedTheme; }
    public String getInterfaceStyle() { return interfaceStyle; }
    public void setInterfaceStyle(String interfaceStyle) { this.interfaceStyle = interfaceStyle; }
    public String getCustomThemeConfig() { return customThemeConfig; }
    public void setCustomThemeConfig(String customThemeConfig) { this.customThemeConfig = customThemeConfig; }
    public UUID getDefaultThemeId() { return defaultThemeId; }
    public void setDefaultThemeId(UUID defaultThemeId) { this.defaultThemeId = defaultThemeId; }

    public int getWaterTargetMl() { return waterTargetMl; }
    public void setWaterTargetMl(int waterTargetMl) { this.waterTargetMl = waterTargetMl; }
    public int getJavaTopicDailyTarget() { return javaTopicDailyTarget; }
    public void setJavaTopicDailyTarget(int javaTopicDailyTarget) { this.javaTopicDailyTarget = javaTopicDailyTarget; }
    public int getCodingProblemDailyTarget() { return codingProblemDailyTarget; }
    public void setCodingProblemDailyTarget(int codingProblemDailyTarget) { this.codingProblemDailyTarget = codingProblemDailyTarget; }
    public BigDecimal getMonthlySavingsTarget() { return monthlySavingsTarget; }
    public void setMonthlySavingsTarget(BigDecimal monthlySavingsTarget) { this.monthlySavingsTarget = monthlySavingsTarget; }
    public BigDecimal getAnnualSavingsTarget() { return annualSavingsTarget; }
    public void setAnnualSavingsTarget(BigDecimal annualSavingsTarget) { this.annualSavingsTarget = annualSavingsTarget; }
    public int getDailyStepsTarget() { return dailyStepsTarget; }
    public void setDailyStepsTarget(int dailyStepsTarget) { this.dailyStepsTarget = dailyStepsTarget; }
    public int getDailyExerciseMinutes() { return dailyExerciseMinutes; }
    public void setDailyExerciseMinutes(int dailyExerciseMinutes) { this.dailyExerciseMinutes = dailyExerciseMinutes; }
    public BigDecimal getSleepTargetHours() { return sleepTargetHours; }
    public void setSleepTargetHours(BigDecimal sleepTargetHours) { this.sleepTargetHours = sleepTargetHours; }
    public BigDecimal getTargetWeightKg() { return targetWeightKg; }
    public void setTargetWeightKg(BigDecimal targetWeightKg) { this.targetWeightKg = targetWeightKg; }

    public String getNightlyReviewTime() { return nightlyReviewTime; }
    public void setNightlyReviewTime(String nightlyReviewTime) { this.nightlyReviewTime = nightlyReviewTime; }
    public String getRestDaysCsv() { return restDaysCsv; }
    public void setRestDaysCsv(String restDaysCsv) { this.restDaysCsv = restDaysCsv; }
    public int getGraceDaysPerMonth() { return graceDaysPerMonth; }
    public void setGraceDaysPerMonth(int graceDaysPerMonth) { this.graceDaysPerMonth = graceDaysPerMonth; }
    public int getStarsPerTask() { return starsPerTask; }
    public void setStarsPerTask(int starsPerTask) { this.starsPerTask = starsPerTask; }
    public int getStarsPerJavaPair() { return starsPerJavaPair; }
    public void setStarsPerJavaPair(int starsPerJavaPair) { this.starsPerJavaPair = starsPerJavaPair; }
    public int getStarsPerCodingPair() { return starsPerCodingPair; }
    public void setStarsPerCodingPair(int starsPerCodingPair) { this.starsPerCodingPair = starsPerCodingPair; }
    public int getStarsPerDailyReview() { return starsPerDailyReview; }
    public void setStarsPerDailyReview(int starsPerDailyReview) { this.starsPerDailyReview = starsPerDailyReview; }
    public int getStarsPerHealthTarget() { return starsPerHealthTarget; }
    public void setStarsPerHealthTarget(int starsPerHealthTarget) { this.starsPerHealthTarget = starsPerHealthTarget; }
    public int getStarsAllTasksBonus() { return starsAllTasksBonus; }
    public void setStarsAllTasksBonus(int starsAllTasksBonus) { this.starsAllTasksBonus = starsAllTasksBonus; }
    public int getStarsMonthlySavings() { return starsMonthlySavings; }
    public void setStarsMonthlySavings(int starsMonthlySavings) { this.starsMonthlySavings = starsMonthlySavings; }
    public int getXpLevelMultiplier() { return xpLevelMultiplier; }
    public void setXpLevelMultiplier(int xpLevelMultiplier) { this.xpLevelMultiplier = xpLevelMultiplier; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
