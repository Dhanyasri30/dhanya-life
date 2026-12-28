package com.mode365.memories;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface MemoryTagRelationRepository extends JpaRepository<MemoryTagRelation, UUID> {
    List<MemoryTagRelation> findByUserId(UUID userId);
    List<MemoryTagRelation> findByMemoryIdAndUserId(UUID memoryId, UUID userId);
    void deleteByMemoryIdAndUserId(UUID memoryId, UUID userId);
    void deleteByTagIdAndUserId(UUID tagId, UUID userId);
}
