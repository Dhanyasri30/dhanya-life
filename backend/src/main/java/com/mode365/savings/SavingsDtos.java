package com.mode365.savings;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class SavingsDtos {
    private SavingsDtos() {}

    public record DepositDto(
            UUID id,
            LocalDate depositDate,
            int depositYear,
            int depositMonth,
            BigDecimal amount,
            String notes,
            Instant createdAt
    ) {
        public static DepositDto from(SavingsDeposit d) {
            return new DepositDto(d.getId(), d.getDepositDate(), d.getDepositYear(), d.getDepositMonth(),
                    d.getAmount(), d.getNotes() == null ? "" : d.getNotes(), d.getCreatedAt());
        }
    }

    public record DepositRequest(
            @NotNull(message = "Deposit date is required.") LocalDate depositDate,
            @Min(2020) @Max(2100) int depositYear,
            @Min(1) @Max(12) int depositMonth,
            // No maximum limit — ₹500 is a target, never a cap!
            @NotNull @DecimalMin(value = "0.01", message = "Amount must be positive.")
            @DecimalMax(value = "100000000.00", message = "Amount exceeds supported precision.")
            BigDecimal amount,
            @Size(max = 300) String notes
    ) {}

    public record MonthTargetOverrideRequest(
            @Min(2020) @Max(2100) int year,
            @Min(1) @Max(12) int month,
            @NotNull @DecimalMin("0.00") @DecimalMax("100000000.00") BigDecimal monthlyTargetAmount,
            @Size(max = 300) String notes
    ) {}

    public record MonthSummaryDto(
            int year,
            int month,
            String monthName,
            BigDecimal targetAmount,
            boolean hasOverride,
            BigDecimal actualSaved,
            BigDecimal remainingToTarget,
            BigDecimal exceededBy,
            boolean targetAchieved,
            boolean targetExceeded,
            BigDecimal cumulativeYearTotal,
            List<DepositDto> deposits
    ) {}

    public record YearSavingsResponse(
            int year,
            BigDecimal defaultMonthlyTarget,
            BigDecimal annualTarget,
            BigDecimal yearlyTotalSaved,
            BigDecimal currentMonthSaved,
            BigDecimal remainingToAnnualTarget,
            BigDecimal annualExceededBy,
            boolean annualTargetAchieved,
            boolean annualTargetExceeded,
            int monthsTargetAchieved,
            String highestMonthName,
            BigDecimal highestMonthAmount,
            BigDecimal averageMonthlySavings,
            int totalDepositsCount,
            List<MonthSummaryDto> months,
            List<DepositDto> allDeposits
    ) {}
}
