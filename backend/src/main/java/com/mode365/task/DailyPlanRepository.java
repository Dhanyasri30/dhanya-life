package com.mode365.task;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DailyPlanRepository extends JpaRepository<DailyPlan, UUID> {
    Optional<DailyPlan> findByUserIdAndPlanDate(UUID userId, LocalDate planDate);
    List<DailyPlan> findByUserIdAndPlanDateBetweenOrderByPlanDateDesc(UUID userId, LocalDate start, LocalDate end);
}
