package com.mode365.finance;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FinanceTransactionRepository extends JpaRepository<FinanceTransaction, UUID> {
    List<FinanceTransaction> findByUserIdAndTxDateBetweenOrderByTxDateDescCreatedAtDesc(UUID userId, LocalDate start, LocalDate end);
    List<FinanceTransaction> findByUserIdOrderByTxDateDescCreatedAtDesc(UUID userId);
    Optional<FinanceTransaction> findByIdAndUserId(UUID id, UUID userId);
}
