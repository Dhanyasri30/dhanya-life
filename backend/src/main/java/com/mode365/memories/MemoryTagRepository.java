package com.mode365.memories;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MemoryTagRepository extends JpaRepository<MemoryTag, UUID> {
    List<MemoryTag> findByUserIdOrderByNameAsc(UUID userId);
    Optional<MemoryTag> findByIdAndUserId(UUID id, UUID userId);
    Optional<MemoryTag> findByUserIdAndNameIgnoreCase(UUID userId, String name);
}
