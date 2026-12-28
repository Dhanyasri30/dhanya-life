package com.mode365.rewards;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface RewardTransactionRepository extends JpaRepository<RewardTransaction, UUID> {
    List<RewardTransaction> findByUserIdOrderByCreatedAtDesc(UUID userId);
    boolean existsByUserIdAndRewardKey(UUID userId, String rewardKey);
}
