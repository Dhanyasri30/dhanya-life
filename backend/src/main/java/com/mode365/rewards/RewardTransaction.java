package com.mode365.rewards;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reward_transactions")
public class RewardTransaction {
    @Id private UUID id;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(name = "reward_key", nullable = false, length = 120) private String rewardKey;
    @Column(name = "source_type", nullable = false, length = 40) private String sourceType;
    @Column(name = "stars_delta", nullable = false) private int starsDelta;
    @Column(name = "xp_delta", nullable = false) private int xpDelta;
    @Column(nullable = false, length = 240) private String description;
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;

    @PrePersist void onCreate() { if (id == null) id = UUID.randomUUID(); createdAt = Instant.now(); }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getRewardKey() { return rewardKey; }
    public void setRewardKey(String rewardKey) { this.rewardKey = rewardKey; }
    public String getSourceType() { return sourceType; }
    public void setSourceType(String sourceType) { this.sourceType = sourceType; }
    public int getStarsDelta() { return starsDelta; }
    public void setStarsDelta(int starsDelta) { this.starsDelta = starsDelta; }
    public int getXpDelta() { return xpDelta; }
    public void setXpDelta(int xpDelta) { this.xpDelta = xpDelta; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Instant getCreatedAt() { return createdAt; }
}
