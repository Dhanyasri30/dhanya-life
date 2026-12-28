package com.mode365.savings;

import com.mode365.common.ApiException;
import com.mode365.settings.SettingsService;
import com.mode365.settings.UserSettings;
import com.mode365.trash.TrashService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class SavingsService {
    private final SavingsDepositRepository depositRepo;
    private final SavingsGoalRepository goalRepo;
    private final SettingsService settingsService;
    private final TrashService trashService;

    public SavingsService(
            SavingsDepositRepository depositRepo,
            SavingsGoalRepository goalRepo,
            SettingsService settingsService,
            TrashService trashService
    ) {
        this.depositRepo = depositRepo;
        this.goalRepo = goalRepo;
        this.settingsService = settingsService;
        this.trashService = trashService;
    }

    /**
     * Always calculates monthly & yearly totals dynamically from real savings_deposits rows.
     * ₹500 (or user's configured target) is strictly a TARGET — NEVER a maximum cap!
     */
    @Transactional(readOnly = true)
    public SavingsDtos.YearSavingsResponse getYearSummary(UUID userId, int year, int currentMonth) {
        UserSettings settings = settingsService.getOrThrowSettings(userId);
        BigDecimal defaultMonthlyTarget = settings.getMonthlySavingsTarget();
        BigDecimal annualTarget = settings.getAnnualSavingsTarget();

        Map<Integer, SavingsGoal> overrides = goalRepo.findByUserIdAndGoalYearOrderByGoalMonthAsc(userId, year)
                .stream().collect(Collectors.toMap(SavingsGoal::getGoalMonth, g -> g));

        List<SavingsDeposit> yearDeposits = depositRepo.findByUserIdAndDepositYearOrderByDepositDateAscCreatedAtAsc(userId, year);
        Map<Integer, List<SavingsDeposit>> byMonth = new HashMap<>();
        for (int m = 1; m <= 12; m++) byMonth.put(m, new ArrayList<>());
        for (SavingsDeposit d : yearDeposits) {
            byMonth.computeIfAbsent(d.getDepositMonth(), k -> new ArrayList<>()).add(d);
        }

        List<SavingsDtos.MonthSummaryDto> months = new ArrayList<>();
        BigDecimal cumulative = BigDecimal.ZERO;
        BigDecimal currentMonthSaved = BigDecimal.ZERO;
        BigDecimal highestAmount = BigDecimal.ZERO;
        String highestName = "—";
        int monthsAchieved = 0;

        for (int m = 1; m <= 12; m++) {
            String mName = Month.of(m).getDisplayName(TextStyle.FULL, Locale.ENGLISH) + " " + year;
            SavingsGoal ov = overrides.get(m);
            BigDecimal mTarget = ov != null ? ov.getMonthlyTargetAmount() : defaultMonthlyTarget;
            List<SavingsDeposit> mDeps = byMonth.getOrDefault(m, List.of());
            BigDecimal mSaved = mDeps.stream().map(SavingsDeposit::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

            cumulative = cumulative.add(mSaved);
            if (m == currentMonth) currentMonthSaved = mSaved;

            BigDecimal remaining = mTarget.subtract(mSaved).max(BigDecimal.ZERO);
            BigDecimal exceeded = mSaved.subtract(mTarget).max(BigDecimal.ZERO);
            boolean achieved = mSaved.compareTo(mTarget) >= 0 && mTarget.compareTo(BigDecimal.ZERO) > 0;
            boolean isExceeded = mSaved.compareTo(mTarget) > 0 && mTarget.compareTo(BigDecimal.ZERO) > 0;
            if (achieved) monthsAchieved++;

            if (mSaved.compareTo(highestAmount) > 0) {
                highestAmount = mSaved;
                highestName = mName;
            }

            List<SavingsDtos.DepositDto> depDtos = mDeps.stream().map(SavingsDtos.DepositDto::from).toList();
            months.add(new SavingsDtos.MonthSummaryDto(
                    year, m, mName, mTarget, ov != null, mSaved, remaining, exceeded,
                    achieved, isExceeded, cumulative, depDtos
            ));
        }

        BigDecimal yearlyTotal = cumulative; // Exact sum of all actual deposits recorded across all 12 months
        BigDecimal remainingAnnual = annualTarget.subtract(yearlyTotal).max(BigDecimal.ZERO);
        BigDecimal exceededAnnual = yearlyTotal.subtract(annualTarget).max(BigDecimal.ZERO);
        boolean annualAchieved = yearlyTotal.compareTo(annualTarget) >= 0 && annualTarget.compareTo(BigDecimal.ZERO) > 0;
        boolean annualExceeded = yearlyTotal.compareTo(annualTarget) > 0 && annualTarget.compareTo(BigDecimal.ZERO) > 0;
        BigDecimal avgMonthly = yearlyTotal.divide(BigDecimal.valueOf(12), 2, RoundingMode.HALF_UP);

        List<SavingsDtos.DepositDto> allDepositsDesc = yearDeposits.stream()
                .sorted(Comparator.comparing(SavingsDeposit::getDepositDate).thenComparing(SavingsDeposit::getCreatedAt).reversed())
                .map(SavingsDtos.DepositDto::from).toList();

        return new SavingsDtos.YearSavingsResponse(
                year, defaultMonthlyTarget, annualTarget, yearlyTotal, currentMonthSaved,
                remainingAnnual, exceededAnnual, annualAchieved, annualExceeded,
                monthsAchieved, highestName, highestAmount, avgMonthly, yearDeposits.size(),
                months, allDepositsDesc
        );
    }

    @Transactional
    public SavingsDtos.DepositDto addDeposit(UUID userId, SavingsDtos.DepositRequest req) {
        SavingsDeposit d = new SavingsDeposit();
        d.setUserId(userId);
        d.setDepositDate(req.depositDate());
        d.setDepositYear(req.depositYear());
        d.setDepositMonth(req.depositMonth());
        d.setAmount(req.amount());
        d.setNotes(req.notes() == null ? "" : req.notes().trim());
        return SavingsDtos.DepositDto.from(depositRepo.save(d));
    }

    @Transactional
    public SavingsDtos.DepositDto updateDeposit(UUID userId, UUID id, SavingsDtos.DepositRequest req) {
        SavingsDeposit d = depositRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Savings deposit not found."));
        d.setDepositDate(req.depositDate());
        d.setDepositYear(req.depositYear());
        d.setDepositMonth(req.depositMonth());
        d.setAmount(req.amount());
        d.setNotes(req.notes() == null ? "" : req.notes().trim());
        return SavingsDtos.DepositDto.from(depositRepo.save(d));
    }

    @Transactional
    public void deleteDeposit(UUID userId, UUID id) {
        SavingsDeposit d = depositRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Savings deposit not found."));
        trashService.snapshot(userId, "SAVINGS_DEPOSIT", d.getId(), "₹" + d.getAmount() + " deposit", d.getDepositDate().toString(), d);
        depositRepo.delete(d);
    }

    @Transactional
    public void upsertMonthTarget(UUID userId, SavingsDtos.MonthTargetOverrideRequest req) {
        SavingsGoal g = goalRepo.findByUserIdAndGoalYearAndGoalMonth(userId, req.year(), req.month())
                .orElseGet(() -> {
                    SavingsGoal n = new SavingsGoal();
                    n.setUserId(userId);
                    n.setGoalYear(req.year());
                    n.setGoalMonth(req.month());
                    return n;
                });
        g.setMonthlyTargetAmount(req.monthlyTargetAmount());
        g.setNotes(req.notes() == null ? "" : req.notes().trim());
        goalRepo.save(g);
    }

    @Transactional
    public void deleteMonthTargetOverride(UUID userId, int year, int month) {
        goalRepo.findByUserIdAndGoalYearAndGoalMonth(userId, year, month).ifPresent(goalRepo::delete);
    }

    @Transactional(readOnly = true)
    public BigDecimal getMonthTotal(UUID userId, int year, int month) {
        return depositRepo.findByUserIdAndDepositYearOrderByDepositDateAscCreatedAtAsc(userId, year).stream()
                .filter(d -> d.getDepositMonth() == month)
                .map(SavingsDeposit::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    @Transactional(readOnly = true)
    public BigDecimal getYearTotal(UUID userId, int year) {
        return depositRepo.findByUserIdAndDepositYearOrderByDepositDateAscCreatedAtAsc(userId, year).stream()
                .map(SavingsDeposit::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    @Transactional(readOnly = true)
    public List<SavingsDtos.DepositDto> exportAll(UUID userId) {
        return depositRepo.findByUserIdOrderByDepositDateDescCreatedAtDesc(userId).stream()
                .map(SavingsDtos.DepositDto::from).toList();
    }
}
