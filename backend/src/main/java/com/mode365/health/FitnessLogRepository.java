package com.mode365.health;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FitnessLogRepository extends JpaRepository<FitnessLog, UUID> {
    List<FitnessLog> findByUserIdAndLogDateOrderByCreatedAtDesc(UUID userId, LocalDate date);
    List<FitnessLog> findByUserIdOrderByLogDateDescCreatedAtDesc(UUID userId);
    Optional<FitnessLog> findByIdAndUserId(UUID id, UUID userId);
}
