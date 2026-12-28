package com.mode365.routine;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RoutineActivityRepository extends JpaRepository<RoutineActivity, UUID> {
    List<RoutineActivity> findByTemplateIdAndUserIdOrderBySortOrderAscCreatedAtAsc(UUID templateId, UUID userId);
    Optional<RoutineActivity> findByIdAndUserId(UUID id, UUID userId);
    List<RoutineActivity> findByUserIdOrderByTemplateIdAscSortOrderAsc(UUID userId);
}
