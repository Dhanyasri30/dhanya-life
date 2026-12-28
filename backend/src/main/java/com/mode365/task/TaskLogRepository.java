package com.mode365.task;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface TaskLogRepository extends JpaRepository<TaskLog, UUID> {
    List<TaskLog> findByTaskIdAndUserIdOrderByCreatedAtDesc(UUID taskId, UUID userId);
}
