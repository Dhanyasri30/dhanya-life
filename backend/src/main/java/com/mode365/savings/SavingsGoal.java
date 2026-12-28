package com.mode365.savings;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "savings_goals")
public class SavingsGoal {
    @Id private UUID id;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(name = "goal_year", nullable = false) private int goalYear;
    @Column(name = "goal_month", nullable = false) private int goalMonth;
    @Column(name = "monthly_target_amount", nullable = false, precision = 12, scale = 2) private BigDecimal monthlyTargetAmount;
    @Column(length = 300) private String notes;
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    @PrePersist void onCreate() { if (id == null) id = UUID.randomUUID(); Instant n = Instant.now(); createdAt = n; updatedAt = n; }
    @PreUpdate void onUpdate() { updatedAt = Instant.now(); }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public int getGoalYear() { return goalYear; }
    public void setGoalYear(int goalYear) { this.goalYear = goalYear; }
    public int getGoalMonth() { return goalMonth; }
    public void setGoalMonth(int goalMonth) { this.goalMonth = goalMonth; }
    public BigDecimal getMonthlyTargetAmount() { return monthlyTargetAmount; }
    public void setMonthlyTargetAmount(BigDecimal monthlyTargetAmount) { this.monthlyTargetAmount = monthlyTargetAmount; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
