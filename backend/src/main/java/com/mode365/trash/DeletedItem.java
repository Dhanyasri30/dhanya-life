package com.mode365.trash;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "deleted_items_trash")
public class DeletedItem {
    @Id private UUID id;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(name = "entity_type", nullable = false, length = 40) private String entityType;
    @Column(name = "original_id", nullable = false) private UUID originalId;
    @Column(nullable = false, length = 200) private String title;
    @Column(length = 500) private String summary;
    @Column(name = "payload_json", nullable = false, columnDefinition = "TEXT") private String payloadJson;
    @Column(name = "deleted_at", nullable = false, updatable = false) private Instant deletedAt;
    @Column(name = "expires_at", nullable = false) private Instant expiresAt;

    @PrePersist
    void onCreate() {
        if (id == null) id = UUID.randomUUID();
        if (deletedAt == null) deletedAt = Instant.now();
        if (expiresAt == null) expiresAt = deletedAt.plusSeconds(30L * 24 * 3600);
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getEntityType() { return entityType; }
    public void setEntityType(String entityType) { this.entityType = entityType; }
    public UUID getOriginalId() { return originalId; }
    public void setOriginalId(UUID originalId) { this.originalId = originalId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public String getPayloadJson() { return payloadJson; }
    public void setPayloadJson(String payloadJson) { this.payloadJson = payloadJson; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
}
