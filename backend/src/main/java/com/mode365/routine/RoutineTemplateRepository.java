package com.mode365.routine;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RoutineTemplateRepository extends JpaRepository<RoutineTemplate, UUID> {
    List<RoutineTemplate> findByUserIdOrderBySortOrderAscCreatedAtAsc(UUID userId);
    Optional<RoutineTemplate> findByIdAndUserId(UUID id, UUID userId);
    Optional<RoutineTemplate> findFirstByUserIdAndActiveTrueOrderBySortOrderAsc(UUID userId);
    long countByUserId(UUID userId);
}
