package com.mode365.memories;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "memory_tag_relations")
public class MemoryTagRelation {
    @Id private UUID id;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(name = "memory_id", nullable = false) private UUID memoryId;
    @Column(name = "tag_id", nullable = false) private UUID tagId;

    @PrePersist
    void onCreate() {
        if (id == null) id = UUID.randomUUID();
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public UUID getMemoryId() { return memoryId; }
    public void setMemoryId(UUID memoryId) { this.memoryId = memoryId; }
    public UUID getTagId() { return tagId; }
    public void setTagId(UUID tagId) { this.tagId = tagId; }
}
