package com.mode365.motivation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MotivationalQuoteRepository extends JpaRepository<MotivationalQuote, UUID> {
    @Query("SELECT q FROM MotivationalQuote q WHERE q.userId IS NULL OR q.userId = :userId ORDER BY q.createdAt ASC")
    List<MotivationalQuote> findAvailableForUser(@Param("userId") UUID userId);

    Optional<MotivationalQuote> findByIdAndUserId(UUID id, UUID userId);
}
