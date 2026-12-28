package com.mode365.motivation;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DailyQuoteHistoryRepository extends JpaRepository<DailyQuoteHistory, UUID> {
    Optional<DailyQuoteHistory> findByUserIdAndQuoteDate(UUID userId, LocalDate quoteDate);
    List<DailyQuoteHistory> findByUserIdOrderByQuoteDateDesc(UUID userId);
}
