package com.mode365.health;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SleepLogRepository extends JpaRepository<SleepLog, UUID> {
    List<SleepLog> findByUserIdOrderBySleepDateDescCreatedAtDesc(UUID userId);
    Optional<SleepLog> findByIdAndUserId(UUID id, UUID userId);
}
