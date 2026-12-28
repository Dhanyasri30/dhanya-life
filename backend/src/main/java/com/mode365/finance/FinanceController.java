package com.mode365.finance;

import com.mode365.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/finance")
public class FinanceController {
    private final FinanceService financeService;

    public FinanceController(FinanceService financeService) {
        this.financeService = financeService;
    }

    @GetMapping("/categories")
    public ResponseEntity<List<FinanceDtos.CategoryDto>> categories(@AuthenticationPrincipal UserPrincipal p) {
        return ResponseEntity.ok(financeService.listCategories(p.getId()));
    }

    @PostMapping("/categories")
    public ResponseEntity<FinanceDtos.CategoryDto> createCategory(@AuthenticationPrincipal UserPrincipal p, @Valid @RequestBody FinanceDtos.CreateCategoryRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(financeService.createCategory(p.getId(), req));
    }

    @DeleteMapping("/categories/{id}")
    public ResponseEntity<Map<String, String>> deleteCategory(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        financeService.deleteCategory(p.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Category deleted."));
    }

    @GetMapping("/monthly")
    public ResponseEntity<FinanceDtos.MonthlyFinanceResponse> monthly(
            @AuthenticationPrincipal UserPrincipal p, @RequestParam int year, @RequestParam int month) {
        return ResponseEntity.ok(financeService.getMonthly(p.getId(), year, month));
    }

    @GetMapping("/yearly")
    public ResponseEntity<FinanceDtos.YearlyFinanceResponse> yearly(@AuthenticationPrincipal UserPrincipal p, @RequestParam int year) {
        return ResponseEntity.ok(financeService.getYearly(p.getId(), year));
    }

    @PostMapping("/transactions")
    public ResponseEntity<FinanceDtos.TransactionDto> addTx(@AuthenticationPrincipal UserPrincipal p, @Valid @RequestBody FinanceDtos.TransactionRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(financeService.addTransaction(p.getId(), req));
    }

    @PutMapping("/transactions/{id}")
    public ResponseEntity<FinanceDtos.TransactionDto> updateTx(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id, @Valid @RequestBody FinanceDtos.TransactionRequest req) {
        return ResponseEntity.ok(financeService.updateTransaction(p.getId(), id, req));
    }

    @DeleteMapping("/transactions/{id}")
    public ResponseEntity<Map<String, String>> deleteTx(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        financeService.deleteTransaction(p.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Transaction deleted."));
    }

    @PutMapping("/budgets")
    public ResponseEntity<Map<String, String>> upsertBudget(@AuthenticationPrincipal UserPrincipal p, @Valid @RequestBody FinanceDtos.BudgetRequest req) {
        financeService.upsertBudget(p.getId(), req);
        return ResponseEntity.ok(Map.of("message", "Budget saved."));
    }

    @DeleteMapping("/budgets/{id}")
    public ResponseEntity<Map<String, String>> deleteBudget(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        financeService.deleteBudget(p.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Budget deleted."));
    }
}
