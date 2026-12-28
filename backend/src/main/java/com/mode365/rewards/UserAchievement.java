package com.mode365.rewards;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_achievements")
public class UserAchievement {
    @Id private UUID id;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(name = "achievement_key", nullable = false, length = 64) private String achievementKey;
    @Column(name = "unlocked_at", nullable = false) private Instant unlockedAt;

    @PrePersist void onCreate() { if (id == null) id = UUID.randomUUID(); if (unlockedAt == null) unlockedAt = Instant.now(); }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getAchievementKey() { return achievementKey; }
    public void setAchievementKey(String achievementKey) { this.achievementKey = achievementKey; }
    public Instant getUnlockedAt() { return unlockedAt; }
    public void setUnlockedAt(Instant unlockedAt) { this.unlockedAt = unlockedAt; }
}
