package com.mode365.trash;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DeletedItemRepository extends JpaRepository<DeletedItem, UUID> {
    List<DeletedItem> findByUserIdOrderByDeletedAtDesc(UUID userId);
    Optional<DeletedItem> findByIdAndUserId(UUID id, UUID userId);
}
