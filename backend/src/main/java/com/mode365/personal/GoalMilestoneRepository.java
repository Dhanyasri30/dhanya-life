package com.mode365.personal;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface GoalMilestoneRepository extends JpaRepository<GoalMilestone, UUID> {
    List<GoalMilestone> findByGoalIdAndUserIdOrderBySortOrderAscCreatedAtAsc(UUID goalId, UUID userId);
    Optional<GoalMilestone> findByIdAndUserId(UUID id, UUID userId);
}
