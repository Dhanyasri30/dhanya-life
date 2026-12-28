package com.mode365.learning;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "learning_topics")
public class LearningTopic {
    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 40)
    private String subject = "JAVA";

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 60)
    private String track = "Core Java";

    @Column(length = 4000)
    private String explanation;

    @Column(name = "key_concepts", length = 2000)
    private String keyConcepts;

    @Column(length = 2000)
    private String syntax;

    @Column(name = "code_examples", length = 4000)
    private String codeExamples;

    @Column(length = 3000)
    private String notes;

    @Column(length = 1500)
    private String resources;

    @Column(nullable = false, length = 16)
    private String difficulty = "BEGINNER";

    @Column(nullable = false, length = 24)
    private String status = "NOT_STARTED";

    @Column(name = "date_learned")
    private LocalDate dateLearned;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;

    @Column(name = "is_default", nullable = false)
    private boolean isDefault = false;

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
    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getTrack() { return track; }
    public void setTrack(String track) { this.track = track; }
    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }
    public String getKeyConcepts() { return keyConcepts; }
    public void setKeyConcepts(String keyConcepts) { this.keyConcepts = keyConcepts; }
    public String getSyntax() { return syntax; }
    public void setSyntax(String syntax) { this.syntax = syntax; }
    public String getCodeExamples() { return codeExamples; }
    public void setCodeExamples(String codeExamples) { this.codeExamples = codeExamples; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public String getResources() { return resources; }
    public void setResources(String resources) { this.resources = resources; }
    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDate getDateLearned() { return dateLearned; }
    public void setDateLearned(LocalDate dateLearned) { this.dateLearned = dateLearned; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public boolean isDefault() { return isDefault; }
    public void setDefault(boolean aDefault) { isDefault = aDefault; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
