package com.mode365.savings;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SavingsGoalRepository extends JpaRepository<SavingsGoal, UUID> {
    List<SavingsGoal> findByUserIdAndGoalYearOrderByGoalMonthAsc(UUID userId, int year);
    Optional<SavingsGoal> findByUserIdAndGoalYearAndGoalMonth(UUID userId, int year, int month);
}
