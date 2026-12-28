package com.mode365.settings;

import com.mode365.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "notification_preferences")
public class NotificationPreferences {
    @Id
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "routine_reminders", nullable = false)
    private boolean routineReminders = true;

    @Column(name = "water_reminders", nullable = false)
    private boolean waterReminders = true;

    @Column(name = "nightly_review_reminder", nullable = false)
    private boolean nightlyReviewReminder = true;

    @Column(name = "learning_reminders", nullable = false)
    private boolean learningReminders = true;

    @Column(name = "savings_reminders", nullable = false)
    private boolean savingsReminders = true;

    @Column(name = "streak_alerts", nullable = false)
    private boolean streakAlerts = true;

    @Column(name = "daily_quote_alert", nullable = false)
    private boolean dailyQuoteAlert = false;

    @Column(name = "email_digest", nullable = false)
    private boolean emailDigest = false;

    @Column(name = "quiet_hours_start", nullable = false, length = 8)
    private String quietHoursStart = "22:30";

    @Column(name = "quiet_hours_end", nullable = false, length = 8)
    private String quietHoursEnd = "06:15";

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

    public boolean isRoutineReminders() { return routineReminders; }
    public void setRoutineReminders(boolean routineReminders) { this.routineReminders = routineReminders; }
    public boolean isWaterReminders() { return waterReminders; }
    public void setWaterReminders(boolean waterReminders) { this.waterReminders = waterReminders; }
    public boolean isNightlyReviewReminder() { return nightlyReviewReminder; }
    public void setNightlyReviewReminder(boolean nightlyReviewReminder) { this.nightlyReviewReminder = nightlyReviewReminder; }
    public boolean isLearningReminders() { return learningReminders; }
    public void setLearningReminders(boolean learningReminders) { this.learningReminders = learningReminders; }
    public boolean isSavingsReminders() { return savingsReminders; }
    public void setSavingsReminders(boolean savingsReminders) { this.savingsReminders = savingsReminders; }
    public boolean isStreakAlerts() { return streakAlerts; }
    public void setStreakAlerts(boolean streakAlerts) { this.streakAlerts = streakAlerts; }
    public boolean isDailyQuoteAlert() { return dailyQuoteAlert; }
    public void setDailyQuoteAlert(boolean dailyQuoteAlert) { this.dailyQuoteAlert = dailyQuoteAlert; }
    public boolean isEmailDigest() { return emailDigest; }
    public void setEmailDigest(boolean emailDigest) { this.emailDigest = emailDigest; }
    public String getQuietHoursStart() { return quietHoursStart; }
    public void setQuietHoursStart(String quietHoursStart) { this.quietHoursStart = quietHoursStart; }
    public String getQuietHoursEnd() { return quietHoursEnd; }
    public void setQuietHoursEnd(String quietHoursEnd) { this.quietHoursEnd = quietHoursEnd; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
