package com.mode365.health;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MoodLogRepository extends JpaRepository<MoodLog, UUID> {
    Optional<MoodLog> findByUserIdAndLogDate(UUID userId, LocalDate date);
    List<MoodLog> findByUserIdOrderByLogDateDesc(UUID userId);
    Optional<MoodLog> findByIdAndUserId(UUID id, UUID userId);
}
