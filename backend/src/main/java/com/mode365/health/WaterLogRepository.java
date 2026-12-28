package com.mode365.health;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WaterLogRepository extends JpaRepository<WaterLog, UUID> {
    List<WaterLog> findByUserIdAndLogDateOrderByCreatedAtAsc(UUID userId, LocalDate date);
    List<WaterLog> findByUserIdAndLogDateBetweenOrderByLogDateAscCreatedAtAsc(UUID userId, LocalDate start, LocalDate end);
    List<WaterLog> findByUserIdOrderByLogDateDescCreatedAtDesc(UUID userId);
    Optional<WaterLog> findByIdAndUserId(UUID id, UUID userId);
}
