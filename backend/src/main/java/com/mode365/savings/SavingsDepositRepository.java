package com.mode365.savings;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SavingsDepositRepository extends JpaRepository<SavingsDeposit, UUID> {
    List<SavingsDeposit> findByUserIdAndDepositYearOrderByDepositDateAscCreatedAtAsc(UUID userId, int year);
    List<SavingsDeposit> findByUserIdOrderByDepositDateDescCreatedAtDesc(UUID userId);
    Optional<SavingsDeposit> findByIdAndUserId(UUID id, UUID userId);
}
