package com.mode365.task;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "tasks")
public class Task {
    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "category_id")
    private UUID categoryId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(length = 1000)
    private String description;

    @Column(name = "task_date", nullable = false)
    private LocalDate taskDate;

    @Column(nullable = false, length = 16)
    private String priority = "MEDIUM";

    @Column(nullable = false, length = 24)
    private String status = "PENDING";

    @Column(name = "start_time", length = 8)
    private String startTime;

    @Column(name = "deadline_time", length = 8)
    private String deadlineTime;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;

    @Column(name = "carried_from_task_id")
    private UUID carriedFromTaskId;

    @Column(name = "carried_to_date")
    private LocalDate carriedToDate;

    @Column(name = "reward_granted", nullable = false)
    private boolean rewardGranted = false;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    public void onCreate() {
        if (this.id == null) this.id = UUID.randomUUID();
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    public void onUpdate() { this.updatedAt = Instant.now(); }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public UUID getCategoryId() { return categoryId; }
    public void setCategoryId(UUID categoryId) { this.categoryId = categoryId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public LocalDate getTaskDate() { return taskDate; }
    public void setTaskDate(LocalDate taskDate) { this.taskDate = taskDate; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getStartTime() { return startTime; }
    public void setStartTime(String startTime) { this.startTime = startTime; }
    public String getDeadlineTime() { return deadlineTime; }
    public void setDeadlineTime(String deadlineTime) { this.deadlineTime = deadlineTime; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public UUID getCarriedFromTaskId() { return carriedFromTaskId; }
    public void setCarriedFromTaskId(UUID carriedFromTaskId) { this.carriedFromTaskId = carriedFromTaskId; }
    public LocalDate getCarriedToDate() { return carriedToDate; }
    public void setCarriedToDate(LocalDate carriedToDate) { this.carriedToDate = carriedToDate; }
    public boolean isRewardGranted() { return rewardGranted; }
    public void setRewardGranted(boolean rewardGranted) { this.rewardGranted = rewardGranted; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
