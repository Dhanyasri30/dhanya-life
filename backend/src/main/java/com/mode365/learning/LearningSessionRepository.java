package com.mode365.learning;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LearningSessionRepository extends JpaRepository<LearningSession, UUID> {
    List<LearningSession> findByUserIdOrderBySessionDateDescCreatedAtDesc(UUID userId);
    Optional<LearningSession> findByIdAndUserId(UUID id, UUID userId);
}
