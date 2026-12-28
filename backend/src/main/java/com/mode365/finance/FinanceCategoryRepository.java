package com.mode365.finance;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FinanceCategoryRepository extends JpaRepository<FinanceCategory, UUID> {
    List<FinanceCategory> findByUserIdOrderByKindAscNameAsc(UUID userId);
    Optional<FinanceCategory> findByIdAndUserId(UUID id, UUID userId);
    boolean existsByUserIdAndNameIgnoreCaseAndKind(UUID userId, String name, String kind);
    long countByUserId(UUID userId);
}
