package com.mode365.memories;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MemoryAlbumItemRepository extends JpaRepository<MemoryAlbumItem, UUID> {
    List<MemoryAlbumItem> findByUserId(UUID userId);
    List<MemoryAlbumItem> findByAlbumIdAndUserId(UUID albumId, UUID userId);
    List<MemoryAlbumItem> findByMemoryIdAndUserId(UUID memoryId, UUID userId);
    Optional<MemoryAlbumItem> findByAlbumIdAndMemoryIdAndUserId(UUID albumId, UUID memoryId, UUID userId);
    void deleteByMemoryIdAndUserId(UUID memoryId, UUID userId);
    void deleteByAlbumIdAndUserId(UUID albumId, UUID userId);
}
