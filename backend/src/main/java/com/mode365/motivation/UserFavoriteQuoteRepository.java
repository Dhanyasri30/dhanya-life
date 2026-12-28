package com.mode365.motivation;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserFavoriteQuoteRepository extends JpaRepository<UserFavoriteQuote, UUID> {
    List<UserFavoriteQuote> findByUserId(UUID userId);
    Optional<UserFavoriteQuote> findByUserIdAndQuoteId(UUID userId, UUID quoteId);
}
