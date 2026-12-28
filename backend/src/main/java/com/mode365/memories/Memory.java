package com.mode365.memories;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "memories")
public class Memory {
    @Id private UUID id;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(nullable = false, length = 180) private String title;
    @Column(name = "event_date", nullable = false) private LocalDate eventDate;
    @Column(nullable = false, length = 4000) private String description;
    @Column(name = "people_involved", length = 400) private String peopleInvolved;
    @Column(name = "location_text", length = 240) private String locationText;
    @Column(nullable = false, length = 60) private String category = "Personal";
    @Column(length = 24) private String mood;
    @Column(name = "personal_notes", length = 4000) private String personalNotes;
    @Column(name = "is_favorite", nullable = false) private boolean favorite;
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    @PrePersist
    void onCreate() {
        if (id == null) id = UUID.randomUUID();
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() { updatedAt = Instant.now(); }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public LocalDate getEventDate() { return eventDate; }
    public void setEventDate(LocalDate eventDate) { this.eventDate = eventDate; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getPeopleInvolved() { return peopleInvolved; }
    public void setPeopleInvolved(String peopleInvolved) { this.peopleInvolved = peopleInvolved; }
    public String getLocationText() { return locationText; }
    public void setLocationText(String locationText) { this.locationText = locationText; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getMood() { return mood; }
    public void setMood(String mood) { this.mood = mood; }
    public String getPersonalNotes() { return personalNotes; }
    public void setPersonalNotes(String personalNotes) { this.personalNotes = personalNotes; }
    public boolean isFavorite() { return favorite; }
    public void setFavorite(boolean favorite) { this.favorite = favorite; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
