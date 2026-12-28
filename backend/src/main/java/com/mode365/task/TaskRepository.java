package com.mode365.task;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TaskRepository extends JpaRepository<Task, UUID> {
    List<Task> findByUserIdAndTaskDateOrderBySortOrderAscCreatedAtAsc(UUID userId, LocalDate taskDate);
    List<Task> findByUserIdAndTaskDateBetweenOrderByTaskDateDescSortOrderAscCreatedAtAsc(UUID userId, LocalDate start, LocalDate end);
    List<Task> findByUserIdOrderByTaskDateDescSortOrderAscCreatedAtAsc(UUID userId);
    Optional<Task> findByIdAndUserId(UUID id, UUID userId);
    long countByUserId(UUID userId);
    long countByUserIdAndStatus(UUID userId, String status);
}
