package com.mode365.personal;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface HabitLogRepository extends JpaRepository<HabitLog, UUID> {
    List<HabitLog> findByHabitIdAndUserIdAndLogDateBetweenOrderByLogDateAsc(UUID habitId, UUID userId, LocalDate start, LocalDate end);
    Optional<HabitLog> findByHabitIdAndUserIdAndLogDate(UUID habitId, UUID userId, LocalDate date);
    long countByUserIdAndLogDateAndCompletedTrue(UUID userId, LocalDate date);
}
