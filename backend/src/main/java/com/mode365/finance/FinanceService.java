package com.mode365.finance;

import com.mode365.common.ApiException;
import com.mode365.trash.TrashService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class FinanceService {
    private final FinanceCategoryRepository catRepo;
    private final FinanceTransactionRepository txRepo;
    private final BudgetRepository budgetRepo;
    private final TrashService trashService;

    public FinanceService(FinanceCategoryRepository catRepo, FinanceTransactionRepository txRepo, BudgetRepository budgetRepo, TrashService trashService) {
        this.catRepo = catRepo;
        this.txRepo = txRepo;
        this.budgetRepo = budgetRepo;
        this.trashService = trashService;
    }

    @Transactional
    public void ensureDefaultCategories(UUID userId) {
        if (catRepo.countByUserId(userId) > 0) return;
        String[][] expenses = {
                {"Food", "#F59E0B"},
                {"Travel", "#3B82F6"},
                {"Education", "#8B5CF6"},
                {"Shopping", "#EC4899"},
                {"Personal", "#06B6D4"},
                {"Entertainment", "#F43F5E"},
                {"Bills", "#64748B"},
                {"Other", "#10B981"}
        };
        for (String[] row : expenses) {
            FinanceCategory c = new FinanceCategory();
            c.setUserId(userId); c.setName(row[0]); c.setKind("EXPENSE"); c.setColorHex(row[1]); c.setDefault(true);
            catRepo.save(c);
        }
        String[][] incomes = {
                {"Allowance / Pocket Money", "#10B981"},
                {"Salary / Stipend", "#3B82F6"},
                {"Gift / Other Income", "#8B5CF6"}
        };
        for (String[] row : incomes) {
            FinanceCategory c = new FinanceCategory();
            c.setUserId(userId); c.setName(row[0]); c.setKind("INCOME"); c.setColorHex(row[1]); c.setDefault(true);
            catRepo.save(c);
        }
    }

    @Transactional
    public List<FinanceDtos.CategoryDto> listCategories(UUID userId) {
        ensureDefaultCategories(userId);
        return catRepo.findByUserIdOrderByKindAscNameAsc(userId).stream().map(FinanceDtos.CategoryDto::from).toList();
    }

    @Transactional
    public FinanceDtos.CategoryDto createCategory(UUID userId, FinanceDtos.CreateCategoryRequest req) {
        ensureDefaultCategories(userId);
        String name = req.name().trim();
        if (catRepo.existsByUserIdAndNameIgnoreCaseAndKind(userId, name, req.kind())) {
            throw ApiException.conflict("Category already exists for " + req.kind());
        }
        FinanceCategory c = new FinanceCategory();
        c.setUserId(userId); c.setName(name); c.setKind(req.kind());
        c.setColorHex(req.colorHex() == null || req.colorHex().isBlank() ? "#3B82F6" : req.colorHex().toUpperCase());
        c.setDefault(false);
        return FinanceDtos.CategoryDto.from(catRepo.save(c));
    }

    @Transactional
    public void deleteCategory(UUID userId, UUID id) {
        catRepo.delete(catRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Category not found.")));
    }

    @Transactional
    public FinanceDtos.MonthlyFinanceResponse getMonthly(UUID userId, int year, int month) {
        ensureDefaultCategories(userId);
        YearMonth ym = YearMonth.of(year, month);
        List<FinanceTransaction> txs = txRepo.findByUserIdAndTxDateBetweenOrderByTxDateDescCreatedAtDesc(
                userId, ym.atDay(1), ym.atEndOfMonth());
        Map<UUID, FinanceCategory> cats = catRepo.findByUserIdOrderByKindAscNameAsc(userId)
                .stream().collect(Collectors.toMap(FinanceCategory::getId, c -> c));

        BigDecimal income = BigDecimal.ZERO;
        BigDecimal expense = BigDecimal.ZERO;
        Map<UUID, BigDecimal> spendByCatId = new HashMap<>();
        Map<String, FinanceDtos.CategorySpendDto> spendByName = new LinkedHashMap<>();

        List<FinanceDtos.TransactionDto> txDtos = new ArrayList<>();
        for (FinanceTransaction tx : txs) {
            FinanceCategory c = tx.getCategoryId() != null ? cats.get(tx.getCategoryId()) : null;
            String cname = c != null ? c.getName() : "Uncategorized";
            String ccol = c != null ? c.getColorHex() : "#64748B";
            if ("INCOME".equals(tx.getTxType())) {
                income = income.add(tx.getAmount());
            } else {
                expense = expense.add(tx.getAmount());
                if (tx.getCategoryId() != null) spendByCatId.merge(tx.getCategoryId(), tx.getAmount(), BigDecimal::add);
                FinanceDtos.CategorySpendDto prev = spendByName.get(cname);
                spendByName.put(cname, new FinanceDtos.CategorySpendDto(cname, ccol,
                        (prev == null ? BigDecimal.ZERO : prev.amount()).add(tx.getAmount())));
            }
            txDtos.add(new FinanceDtos.TransactionDto(
                    tx.getId(), tx.getCategoryId(), cname, ccol, tx.getTxType(), tx.getAmount(),
                    tx.getTxDate(), tx.getDescription(), nz(tx.getPaymentMethod()), nz(tx.getNotes()), tx.getCreatedAt()
            ));
        }

        List<Budget> budgets = budgetRepo.findByUserIdAndBudgetYearAndBudgetMonth(userId, year, month);
        BigDecimal overallBudget = BigDecimal.ZERO;
        List<FinanceDtos.BudgetSummaryDto> catBudgets = new ArrayList<>();
        for (Budget b : budgets) {
            if (b.getCategoryId() == null) {
                overallBudget = b.getBudgetAmount();
            } else {
                FinanceCategory c = cats.get(b.getCategoryId());
                BigDecimal spent = spendByCatId.getOrDefault(b.getCategoryId(), BigDecimal.ZERO);
                catBudgets.add(new FinanceDtos.BudgetSummaryDto(
                        b.getId(), b.getCategoryId(), c != null ? c.getName() : "Category",
                        b.getBudgetAmount(), spent, b.getBudgetAmount().subtract(spent)
                ));
            }
        }

        List<FinanceDtos.CategorySpendDto> spendList = spendByName.values().stream()
                .sorted((a, b) -> b.amount().compareTo(a.amount())).toList();

        return new FinanceDtos.MonthlyFinanceResponse(
                year, month, income, expense, income.subtract(expense),
                overallBudget, overallBudget.subtract(expense), catBudgets, spendList, txDtos
        );
    }

    @Transactional(readOnly = true)
    public FinanceDtos.YearlyFinanceResponse getYearly(UUID userId, int year) {
        List<FinanceTransaction> txs = txRepo.findByUserIdAndTxDateBetweenOrderByTxDateDescCreatedAtDesc(
                userId, LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31));
        BigDecimal income = BigDecimal.ZERO, expense = BigDecimal.ZERO;
        for (FinanceTransaction tx : txs) {
            if ("INCOME".equals(tx.getTxType())) income = income.add(tx.getAmount());
            else expense = expense.add(tx.getAmount());
        }
        return new FinanceDtos.YearlyFinanceResponse(year, income, expense, income.subtract(expense));
    }

    @Transactional
    public FinanceDtos.TransactionDto addTransaction(UUID userId, FinanceDtos.TransactionRequest req) {
        ensureDefaultCategories(userId);
        FinanceCategory c = resolveOwnedCategory(userId, req.categoryId());
        FinanceTransaction tx = new FinanceTransaction();
        tx.setUserId(userId);
        tx.setCategoryId(req.categoryId());
        tx.setTxType(req.txType());
        tx.setAmount(req.amount());
        tx.setTxDate(req.txDate());
        tx.setDescription(req.description().trim());
        tx.setPaymentMethod(nz(req.paymentMethod()));
        tx.setNotes(nz(req.notes()));
        FinanceTransaction saved = txRepo.save(tx);
        return new FinanceDtos.TransactionDto(saved.getId(), saved.getCategoryId(),
                c != null ? c.getName() : "Uncategorized", c != null ? c.getColorHex() : "#64748B",
                saved.getTxType(), saved.getAmount(), saved.getTxDate(), saved.getDescription(),
                saved.getPaymentMethod(), saved.getNotes(), saved.getCreatedAt());
    }

    @Transactional
    public FinanceDtos.TransactionDto updateTransaction(UUID userId, UUID id, FinanceDtos.TransactionRequest req) {
        FinanceTransaction tx = txRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Transaction not found."));
        FinanceCategory c = resolveOwnedCategory(userId, req.categoryId());
        tx.setCategoryId(req.categoryId());
        tx.setTxType(req.txType());
        tx.setAmount(req.amount());
        tx.setTxDate(req.txDate());
        tx.setDescription(req.description().trim());
        tx.setPaymentMethod(nz(req.paymentMethod()));
        tx.setNotes(nz(req.notes()));
        FinanceTransaction saved = txRepo.save(tx);
        return new FinanceDtos.TransactionDto(saved.getId(), saved.getCategoryId(),
                c != null ? c.getName() : "Uncategorized", c != null ? c.getColorHex() : "#64748B",
                saved.getTxType(), saved.getAmount(), saved.getTxDate(), saved.getDescription(),
                saved.getPaymentMethod(), saved.getNotes(), saved.getCreatedAt());
    }

    @Transactional
    public void deleteTransaction(UUID userId, UUID id) {
        FinanceTransaction tx = txRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Transaction not found."));
        trashService.snapshot(userId, "TRANSACTION", tx.getId(), tx.getDescription(), tx.getTxType() + " ₹" + tx.getAmount() + " on " + tx.getTxDate(), tx);
        txRepo.delete(tx);
    }

    @Transactional
    public void upsertBudget(UUID userId, FinanceDtos.BudgetRequest req) {
        if (req.categoryId() != null) resolveOwnedCategory(userId, req.categoryId());
        Budget b = (req.categoryId() == null
                ? budgetRepo.findByUserIdAndBudgetYearAndBudgetMonthAndCategoryIdIsNull(userId, req.year(), req.month())
                : budgetRepo.findByUserIdAndBudgetYearAndBudgetMonthAndCategoryId(userId, req.year(), req.month(), req.categoryId()))
                .orElseGet(() -> {
                    Budget n = new Budget();
                    n.setUserId(userId);
                    n.setBudgetYear(req.year());
                    n.setBudgetMonth(req.month());
                    n.setCategoryId(req.categoryId());
                    return n;
                });
        b.setBudgetAmount(req.budgetAmount());
        budgetRepo.save(b);
    }

    @Transactional
    public void deleteBudget(UUID userId, UUID id) {
        budgetRepo.delete(budgetRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Budget not found.")));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> exportAll(UUID userId) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("categories", catRepo.findByUserIdOrderByKindAscNameAsc(userId).stream().map(FinanceDtos.CategoryDto::from).toList());
        m.put("transactions", txRepo.findByUserIdOrderByTxDateDescCreatedAtDesc(userId));
        return m;
    }

    private FinanceCategory resolveOwnedCategory(UUID userId, UUID categoryId) {
        if (categoryId == null) return null;
        return catRepo.findByIdAndUserId(categoryId, userId)
                .orElseThrow(() -> ApiException.badRequest("Selected finance category not found."));
    }

    private String nz(String s) { return s == null ? "" : s.trim(); }
}
