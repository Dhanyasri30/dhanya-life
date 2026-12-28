package com.mode365.health;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WeightLogRepository extends JpaRepository<WeightLog, UUID> {
    List<WeightLog> findByUserIdOrderByLogDateAscCreatedAtAsc(UUID userId);
    Optional<WeightLog> findByIdAndUserId(UUID id, UUID userId);
}
