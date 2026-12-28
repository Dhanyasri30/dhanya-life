package com.mode365.health;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MealLogRepository extends JpaRepository<MealLog, UUID> {
    List<MealLog> findByUserIdAndLogDateOrderByCreatedAtAsc(UUID userId, LocalDate date);
    List<MealLog> findByUserIdOrderByLogDateDescCreatedAtDesc(UUID userId);
    Optional<MealLog> findByIdAndUserId(UUID id, UUID userId);
}
