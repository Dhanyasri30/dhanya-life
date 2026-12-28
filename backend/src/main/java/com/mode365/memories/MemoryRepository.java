package com.mode365.memories;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MemoryRepository extends JpaRepository<Memory, UUID> {
    List<Memory> findByUserIdOrderByEventDateDescCreatedAtDesc(UUID userId);
    List<Memory> findByUserIdAndEventDateBetweenOrderByEventDateDescCreatedAtDesc(UUID userId, LocalDate start, LocalDate end);
    Optional<Memory> findByIdAndUserId(UUID id, UUID userId);
}
