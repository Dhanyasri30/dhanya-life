package com.mode365.settings;

import com.mode365.audit.AuditService;
import com.mode365.common.ApiException;
import com.mode365.user.User;
import com.mode365.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZoneId;
import java.util.UUID;

@Service
public class SettingsService {
    private final UserRepository userRepository;
    private final UserSettingsRepository settingsRepository;
    private final NotificationPreferencesRepository notificationRepository;
    private final AuditService auditService;

    public SettingsService(
            UserRepository userRepository,
            UserSettingsRepository settingsRepository,
            NotificationPreferencesRepository notificationRepository,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.settingsRepository = settingsRepository;
        this.notificationRepository = notificationRepository;
        this.auditService = auditService;
    }

    @Transactional
    public void ensureDefaultsForUser(User user) {
        if (settingsRepository.findByUserId(user.getId()).isEmpty()) {
            UserSettings s = new UserSettings();
            s.setUser(user);
            settingsRepository.save(s);
        }
        if (notificationRepository.findByUserId(user.getId()).isEmpty()) {
            NotificationPreferences n = new NotificationPreferences();
            n.setUser(user);
            notificationRepository.save(n);
        }
    }

    @Transactional(readOnly = true)
    public UserSettings getOrThrowSettings(UUID userId) {
        return settingsRepository.findByUserId(userId)
                .orElseThrow(() -> ApiException.notFound("User settings not found."));
    }

    @Transactional(readOnly = true)
    public NotificationPreferences getOrThrowNotifications(UUID userId) {
        return notificationRepository.findByUserId(userId)
                .orElseThrow(() -> ApiException.notFound("Notification preferences not found."));
    }

    @Transactional
    public SettingsDtos.SettingsResponse getSettings(UUID userId) {
        // Fast path for existing users: avoids extra users SELECT and duplicate settings/notification queries
        var existingSettings = settingsRepository.findByUserId(userId);
        var existingNotifs = notificationRepository.findByUserId(userId);
        if (existingSettings.isPresent() && existingNotifs.isPresent()) {
            return toResponse(existingSettings.get(), existingNotifs.get());
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found."));
        UserSettings s = existingSettings.orElseGet(() -> {
            UserSettings ns = new UserSettings();
            ns.setUser(user);
            return settingsRepository.save(ns);
        });
        NotificationPreferences n = existingNotifs.orElseGet(() -> {
            NotificationPreferences nn = new NotificationPreferences();
            nn.setUser(user);
            return notificationRepository.save(nn);
        });
        return toResponse(s, n);
    }

    @Transactional
    public SettingsDtos.ThemeDto getTheme(UUID userId) {
        var existingSettings = settingsRepository.findByUserId(userId);
        if (existingSettings.isPresent()) {
            return SettingsDtos.ThemeDto.from(existingSettings.get());
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found."));
        ensureDefaultsForUser(user);
        return SettingsDtos.ThemeDto.from(getOrThrowSettings(userId));
    }

    @Transactional
    public SettingsDtos.ThemeDto updateTheme(UUID userId, SettingsDtos.ThemeDto req, String ip) {
        UserSettings s = getOrThrowSettings(userId);
        applyTheme(s, req);
        UserSettings saved = settingsRepository.save(s);
        auditService.record(userId, "THEME_UPDATED", "user_settings", saved.getId().toString(),
                "mode=" + req.appearanceMode() + ",palette=" + req.accentPalette(), ip);
        return SettingsDtos.ThemeDto.from(saved);
    }

    @Transactional
    public SettingsDtos.SettingsResponse updateSettings(UUID userId, SettingsDtos.UpdateSettingsRequest req, String ip) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found."));
        ensureDefaultsForUser(user);
        UserSettings s = getOrThrowSettings(userId);
        NotificationPreferences n = getOrThrowNotifications(userId);

        if (req.general() != null) {
            SettingsDtos.GeneralSettingsDto g = req.general();
            validateTimeZone(g.timeZone());
            s.setTimeZone(g.timeZone());
            s.setDateFormat(g.dateFormat());
            s.setTimeFormat(g.timeFormat());
            s.setCurrencyCode(g.currencyCode());
            s.setCurrencySymbol(g.currencySymbol());
        }
        if (req.theme() != null) {
            applyTheme(s, req.theme());
        }
        if (req.targets() != null) {
            SettingsDtos.TargetsDto t = req.targets();
            s.setWaterTargetMl(t.waterTargetMl());
            s.setJavaTopicDailyTarget(t.javaTopicDailyTarget());
            s.setCodingProblemDailyTarget(t.codingProblemDailyTarget());
            s.setMonthlySavingsTarget(t.monthlySavingsTarget());
            s.setAnnualSavingsTarget(t.annualSavingsTarget());
            s.setDailyStepsTarget(t.dailyStepsTarget());
            s.setDailyExerciseMinutes(t.dailyExerciseMinutes());
            s.setSleepTargetHours(t.sleepTargetHours());
            s.setTargetWeightKg(t.targetWeightKg());
        }
        if (req.rules() != null) {
            SettingsDtos.RulesDto r = req.rules();
            s.setNightlyReviewTime(r.nightlyReviewTime());
            s.setRestDaysCsv(r.restDaysCsv() == null ? "" : r.restDaysCsv().trim());
            s.setGraceDaysPerMonth(r.graceDaysPerMonth());
            s.setStarsPerTask(r.starsPerTask());
            s.setStarsPerJavaPair(r.starsPerJavaPair());
            s.setStarsPerCodingPair(r.starsPerCodingPair());
            s.setStarsPerDailyReview(r.starsPerDailyReview());
            s.setStarsPerHealthTarget(r.starsPerHealthTarget());
            s.setStarsAllTasksBonus(r.starsAllTasksBonus());
            s.setStarsMonthlySavings(r.starsMonthlySavings());
            s.setXpLevelMultiplier(r.xpLevelMultiplier());
        }
        if (req.notifications() != null) {
            SettingsDtos.NotificationsDto np = req.notifications();
            n.setRoutineReminders(np.routineReminders());
            n.setWaterReminders(np.waterReminders());
            n.setNightlyReviewReminder(np.nightlyReviewReminder());
            n.setLearningReminders(np.learningReminders());
            n.setSavingsReminders(np.savingsReminders());
            n.setStreakAlerts(np.streakAlerts());
            n.setDailyQuoteAlert(np.dailyQuoteAlert());
            n.setEmailDigest(np.emailDigest());
            n.setQuietHoursStart(np.quietHoursStart());
            n.setQuietHoursEnd(np.quietHoursEnd());
            notificationRepository.save(n);
        }

        UserSettings saved = settingsRepository.save(s);
        auditService.record(userId, "SETTINGS_UPDATED", "user_settings", saved.getId().toString(),
                "Updated user preferences", ip);
        return toResponse(saved, n);
    }

    private void applyTheme(UserSettings s, SettingsDtos.ThemeDto t) {
        s.setAppearanceMode(t.appearanceMode());
        s.setAccentPalette(t.accentPalette());
        s.setCustomAccentHex(t.customAccentHex().toUpperCase());
        s.setSidebarStyle(t.sidebarStyle());
        s.setBackgroundStyle(t.backgroundStyle());
        s.setCardStyle(t.cardStyle());
        s.setBorderStyle(t.borderStyle());
        s.setInterfaceDensity(t.interfaceDensity());
        s.setSidebarCollapsed(t.sidebarCollapsed());
        s.setReducedMotion(t.reducedMotion());
        if (t.selectedTheme() != null && !t.selectedTheme().isBlank()) s.setSelectedTheme(t.selectedTheme().trim());
        if (t.interfaceStyle() != null && !t.interfaceStyle().isBlank()) s.setInterfaceStyle(t.interfaceStyle().trim());
        s.setCustomThemeConfig(t.customThemeConfig());
        s.setDefaultThemeId(t.defaultThemeId());
    }

    private void validateTimeZone(String tz) {
        try {
            ZoneId.of(tz);
        } catch (Exception e) {
            throw ApiException.badRequest("Invalid time zone identifier: " + tz);
        }
    }

    private SettingsDtos.SettingsResponse toResponse(UserSettings s, NotificationPreferences n) {
        return new SettingsDtos.SettingsResponse(
                new SettingsDtos.GeneralSettingsDto(
                        s.getTimeZone(), s.getDateFormat(), s.getTimeFormat(), s.getCurrencyCode(), s.getCurrencySymbol()
                ),
                SettingsDtos.ThemeDto.from(s),
                new SettingsDtos.TargetsDto(
                        s.getWaterTargetMl(),
                        s.getJavaTopicDailyTarget(),
                        s.getCodingProblemDailyTarget(),
                        s.getMonthlySavingsTarget(),
                        s.getAnnualSavingsTarget(),
                        s.getDailyStepsTarget(),
                        s.getDailyExerciseMinutes(),
                        s.getSleepTargetHours(),
                        s.getTargetWeightKg()
                ),
                new SettingsDtos.RulesDto(
                        s.getNightlyReviewTime(),
                        s.getRestDaysCsv(),
                        s.getGraceDaysPerMonth(),
                        s.getStarsPerTask(),
                        s.getStarsPerJavaPair(),
                        s.getStarsPerCodingPair(),
                        s.getStarsPerDailyReview(),
                        s.getStarsPerHealthTarget(),
                        s.getStarsAllTasksBonus(),
                        s.getStarsMonthlySavings(),
                        s.getXpLevelMultiplier()
                ),
                SettingsDtos.NotificationsDto.from(n),
                s.getUpdatedAt()
        );
    }
}
