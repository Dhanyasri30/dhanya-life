package com.mode365.memories;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MemoryAlbumRepository extends JpaRepository<MemoryAlbum, UUID> {
    List<MemoryAlbum> findByUserIdOrderByNameAsc(UUID userId);
    Optional<MemoryAlbum> findByIdAndUserId(UUID id, UUID userId);
    Optional<MemoryAlbum> findByUserIdAndNameIgnoreCase(UUID userId, String name);
    List<MemoryAlbum> findByUserIdAndCoverPhotoId(UUID userId, UUID coverPhotoId);
}
