package com.mode365.learning;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LearningTopicRepository extends JpaRepository<LearningTopic, UUID> {
    List<LearningTopic> findByUserIdAndSubjectOrderBySortOrderAscCreatedAtAsc(UUID userId, String subject);
    Optional<LearningTopic> findByIdAndUserId(UUID id, UUID userId);
    long countByUserIdAndSubject(UUID userId, String subject);
    long countByUserIdAndSubjectAndStatus(UUID userId, String subject, String status);
    long countByUserIdAndSubjectAndStatusAndDateLearned(UUID userId, String subject, String status, LocalDate dateLearned);
}
