package com.mode365.finance;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BudgetRepository extends JpaRepository<Budget, UUID> {
    List<Budget> findByUserIdAndBudgetYearAndBudgetMonth(UUID userId, int year, int month);
    Optional<Budget> findByIdAndUserId(UUID id, UUID userId);
    Optional<Budget> findByUserIdAndBudgetYearAndBudgetMonthAndCategoryIdIsNull(UUID userId, int year, int month);
    Optional<Budget> findByUserIdAndBudgetYearAndBudgetMonthAndCategoryId(UUID userId, int year, int month, UUID categoryId);
}
