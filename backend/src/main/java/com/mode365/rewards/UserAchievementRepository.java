package com.mode365.rewards;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface UserAchievementRepository extends JpaRepository<UserAchievement, UUID> {
    List<UserAchievement> findByUserId(UUID userId);
    boolean existsByUserIdAndAchievementKey(UUID userId, String achievementKey);
}
