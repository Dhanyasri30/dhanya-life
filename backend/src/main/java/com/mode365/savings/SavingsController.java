package com.mode365.savings;

import com.mode365.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/savings")
public class SavingsController {
    private final SavingsService savingsService;

    public SavingsController(SavingsService savingsService) {
        this.savingsService = savingsService;
    }

    @GetMapping
    public ResponseEntity<SavingsDtos.YearSavingsResponse> yearSummary(
            @AuthenticationPrincipal UserPrincipal p,
            @RequestParam(defaultValue = "2027") int year,
            @RequestParam(required = false) Integer currentMonth
    ) {
        int cm = currentMonth != null ? currentMonth : LocalDate.now().getMonthValue();
        return ResponseEntity.ok(savingsService.getYearSummary(p.getId(), year, cm));
    }

    @PostMapping("/deposits")
    public ResponseEntity<SavingsDtos.DepositDto> addDeposit(
            @AuthenticationPrincipal UserPrincipal p,
            @Valid @RequestBody SavingsDtos.DepositRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(savingsService.addDeposit(p.getId(), req));
    }

    @PutMapping("/deposits/{id}")
    public ResponseEntity<SavingsDtos.DepositDto> updateDeposit(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @Valid @RequestBody SavingsDtos.DepositRequest req
    ) {
        return ResponseEntity.ok(savingsService.updateDeposit(p.getId(), id, req));
    }

    @DeleteMapping("/deposits/{id}")
    public ResponseEntity<Map<String, String>> deleteDeposit(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id
    ) {
        savingsService.deleteDeposit(p.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Deposit deleted."));
    }

    @PutMapping("/month-target")
    public ResponseEntity<Map<String, String>> setMonthTarget(
            @AuthenticationPrincipal UserPrincipal p,
            @Valid @RequestBody SavingsDtos.MonthTargetOverrideRequest req
    ) {
        savingsService.upsertMonthTarget(p.getId(), req);
        return ResponseEntity.ok(Map.of("message", "Monthly target override saved."));
    }

    @DeleteMapping("/month-target")
    public ResponseEntity<Map<String, String>> clearMonthTarget(
            @AuthenticationPrincipal UserPrincipal p,
            @RequestParam int year,
            @RequestParam int month
    ) {
        savingsService.deleteMonthTargetOverride(p.getId(), year, month);
        return ResponseEntity.ok(Map.of("message", "Monthly target reset to default."));
    }
}
