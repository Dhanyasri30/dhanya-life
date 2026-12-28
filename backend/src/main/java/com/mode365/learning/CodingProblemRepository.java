package com.mode365.learning;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CodingProblemRepository extends JpaRepository<CodingProblem, UUID> {
    List<CodingProblem> findByUserIdOrderByAttemptDateDescCreatedAtDesc(UUID userId);
    Optional<CodingProblem> findByIdAndUserId(UUID id, UUID userId);
    long countByUserIdAndSolvedTrue(UUID userId);
    long countByUserIdAndSolvedTrueAndSolvedDate(UUID userId, LocalDate solvedDate);
}
