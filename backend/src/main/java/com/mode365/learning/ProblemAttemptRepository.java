package com.mode365.learning;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ProblemAttemptRepository extends JpaRepository<ProblemAttempt, UUID> {
    List<ProblemAttempt> findByProblemIdAndUserIdOrderByAttemptDateDescCreatedAtDesc(UUID problemId, UUID userId);
    long countByProblemIdAndUserId(UUID problemId, UUID userId);
}
