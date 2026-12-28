package com.mode365.analytics;

import com.mode365.finance.FinanceService;
import com.mode365.health.HealthService;
import com.mode365.learning.CodingPracticeService;
import com.mode365.learning.JavaLearningService;
import com.mode365.rewards.GamificationService;
import com.mode365.savings.SavingsService;
import com.mode365.security.UserPrincipal;
import com.mode365.task.TaskService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {
    private final TaskService taskService;
    private final JavaLearningService javaService;
    private final CodingPracticeService codingService;
    private final HealthService healthService;
    private final FinanceService financeService;
    private final SavingsService savingsService;
    private final GamificationService gamificationService;

    public AnalyticsController(
            TaskService taskService,
            JavaLearningService javaService,
            CodingPracticeService codingService,
            HealthService healthService,
            FinanceService financeService,
            SavingsService savingsService,
            GamificationService gamificationService
    ) {
        this.taskService = taskService;
        this.javaService = javaService;
        this.codingService = codingService;
        this.healthService = healthService;
        this.financeService = financeService;
        this.savingsService = savingsService;
        this.gamificationService = gamificationService;
    }

    @GetMapping("/overview")
    public ResponseEntity<Map<String, Object>> overview(
            @AuthenticationPrincipal UserPrincipal p,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end,
            @RequestParam(defaultValue = "2027") int savingsYear
    ) {
        UUID userId = p.getId();
        LocalDate e = end != null ? end : LocalDate.now();
        LocalDate s = start != null ? start : e.minusDays(29);
        int days = (int) Math.max(1, Math.min(31, java.time.temporal.ChronoUnit.DAYS.between(s, e) + 1));

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("startDate", s);
        body.put("endDate", e);
        body.put("savingsYear", savingsYear);
        body.put("productivity", taskService.getReport(userId, s, e));
        body.put("java", javaService.listTopics(userId, e).summary());
        body.put("coding", codingService.listProblems(userId, e).stats());
        body.put("water", healthService.getWaterDay(userId, e, days));
        body.put("weight", healthService.getWeightSummary(userId));
        body.put("sleep", healthService.listSleep(userId).stream().limit(14).toList());
        body.put("fitness", healthService.listFitness(userId).stream().limit(30).toList());
        body.put("financeMonthly", financeService.getMonthly(userId, e.getYear(), e.getMonthValue()));
        body.put("financeYearly", financeService.getYearly(userId, e.getYear()));
        body.put("savings", savingsService.getYearSummary(userId, savingsYear, e.getMonthValue()));
        body.put("streaks", gamificationService.computeStreaks(userId, e));
        return ResponseEntity.ok(body);
    }
}
