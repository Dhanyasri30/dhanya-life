package com.mode365.finance;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class FinanceDtos {
    private FinanceDtos() {}

    public record CategoryDto(UUID id, String name, String kind, String colorHex, boolean isDefault) {
        public static CategoryDto from(FinanceCategory c) {
            return new CategoryDto(c.getId(), c.getName(), c.getKind(), c.getColorHex(), c.isDefault());
        }
    }

    public record CreateCategoryRequest(
            @NotBlank @Size(max = 60) String name,
            @NotBlank @Pattern(regexp = "INCOME|EXPENSE") String kind,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String colorHex
    ) {}

    public record TransactionDto(
            UUID id,
            UUID categoryId,
            String categoryName,
            String categoryColor,
            String txType,
            BigDecimal amount,
            LocalDate txDate,
            String description,
            String paymentMethod,
            String notes,
            Instant createdAt
    ) {}

    public record TransactionRequest(
            UUID categoryId,
            @NotBlank @Pattern(regexp = "INCOME|EXPENSE") String txType,
            @NotNull @DecimalMin("0.01") @DecimalMax("100000000.00") BigDecimal amount,
            @NotNull LocalDate txDate,
            @NotBlank @Size(max = 300) String description,
            @Size(max = 40) String paymentMethod,
            @Size(max = 500) String notes
    ) {}

    public record BudgetRequest(
            @Min(2020) @Max(2100) int year,
            @Min(1) @Max(12) int month,
            UUID categoryId, // null = overall monthly budget
            @NotNull @DecimalMin("0.00") @DecimalMax("100000000.00") BigDecimal budgetAmount
    ) {}

    public record BudgetSummaryDto(
            UUID id,
            UUID categoryId,
            String categoryName,
            BigDecimal budgetAmount,
            BigDecimal spentAmount,
            BigDecimal remainingAmount
    ) {}

    public record CategorySpendDto(String categoryName, String colorHex, BigDecimal amount) {}

    public record MonthlyFinanceResponse(
            int year,
            int month,
            BigDecimal totalIncome,
            BigDecimal totalExpense,
            BigDecimal netBalance,
            BigDecimal overallBudget,
            BigDecimal remainingBudget,
            List<BudgetSummaryDto> categoryBudgets,
            List<CategorySpendDto> spendingByCategory,
            List<TransactionDto> transactions
    ) {}

    public record YearlyFinanceResponse(
            int year,
            BigDecimal totalIncome,
            BigDecimal totalExpense,
            BigDecimal netBalance
    ) {}
}
