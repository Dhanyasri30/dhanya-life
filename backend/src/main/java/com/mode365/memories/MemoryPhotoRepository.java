package com.mode365.memories;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MemoryPhotoRepository extends JpaRepository<MemoryPhoto, UUID> {
    List<MemoryPhoto> findByMemoryIdAndUserIdOrderByDisplayOrderAscUploadedAtAsc(UUID memoryId, UUID userId);
    List<MemoryPhoto> findByUserIdOrderByDisplayOrderAscUploadedAtAsc(UUID userId);
    Optional<MemoryPhoto> findByIdAndUserId(UUID id, UUID userId);
    Optional<MemoryPhoto> findByIdAndMemoryIdAndUserId(UUID id, UUID memoryId, UUID userId);
}
