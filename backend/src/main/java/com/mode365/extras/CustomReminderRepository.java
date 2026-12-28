package com.mode365.extras;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CustomReminderRepository extends JpaRepository<CustomReminder, UUID> {
    List<CustomReminder> findByUserIdOrderByReminderTimeAscCreatedAtAsc(UUID userId);
    Optional<CustomReminder> findByIdAndUserId(UUID id, UUID userId);
}
