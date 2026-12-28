package com.mode365.extras;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CustomAchievementRepository extends JpaRepository<CustomAchievement, UUID> {
    List<CustomAchievement> findByUserIdOrderByUnlockedDescCreatedAtDesc(UUID userId);
    Optional<CustomAchievement> findByIdAndUserId(UUID id, UUID userId);
}
