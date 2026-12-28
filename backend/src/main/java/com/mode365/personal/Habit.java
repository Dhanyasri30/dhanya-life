package com.mode365.personal;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "habits")
public class Habit {
    @Id private UUID id;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(nullable = false, length = 120) private String title;
    @Column(length = 400) private String description;
    @Column(nullable = false, length = 16) private String frequency = "DAILY";
    @Column(name = "target_per_period", nullable = false) private int targetPerPeriod = 1;
    @Column(nullable = false) private boolean active = true;
    @Column(name = "color_hex", nullable = false, length = 16) private String colorHex = "#10B981";
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;

    @PrePersist void onCreate() { if (id == null) id = UUID.randomUUID(); createdAt = Instant.now(); }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getFrequency() { return frequency; }
    public void setFrequency(String frequency) { this.frequency = frequency; }
    public int getTargetPerPeriod() { return targetPerPeriod; }
    public void setTargetPerPeriod(int targetPerPeriod) { this.targetPerPeriod = targetPerPeriod; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getColorHex() { return colorHex; }
    public void setColorHex(String colorHex) { this.colorHex = colorHex; }
    public Instant getCreatedAt() { return createdAt; }
}
