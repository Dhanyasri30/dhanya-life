package com.mode365.dashboard;

import com.mode365.health.HealthService;
import com.mode365.learning.CodingPracticeService;
import com.mode365.learning.JavaLearningService;
import com.mode365.rewards.GamificationService;
import com.mode365.savings.SavingsService;
import com.mode365.motivation.QuoteDtos;
import com.mode365.motivation.QuoteService;
import com.mode365.routine.RoutineDtos;
import com.mode365.routine.RoutineService;
import com.mode365.security.UserPrincipal;
import com.mode365.settings.SettingsDtos;
import com.mode365.settings.SettingsService;
import com.mode365.task.TaskDtos;
import com.mode365.task.TaskService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    private final SettingsService settingsService;
    private final TaskService taskService;
    private final RoutineService routineService;
    private final QuoteService quoteService;
    private final JavaLearningService javaService;
    private final CodingPracticeService codingService;
    private final HealthService healthService;
    private final SavingsService savingsService;
    private final GamificationService gamificationService;

    public DashboardController(
            SettingsService settingsService,
            TaskService taskService,
            RoutineService routineService,
            QuoteService quoteService,
            JavaLearningService javaService,
            CodingPracticeService codingService,
            HealthService healthService,
            SavingsService savingsService,
            GamificationService gamificationService
    ) {
        this.settingsService = settingsService;
        this.taskService = taskService;
        this.routineService = routineService;
        this.quoteService = quoteService;
        this.javaService = javaService;
        this.codingService = codingService;
        this.healthService = healthService;
        this.savingsService = savingsService;
        this.gamificationService = gamificationService;
    }

    @GetMapping("/overview")
    public ResponseEntity<Map<String, Object>> overview(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        UUID userId = principal.getId();
        SettingsDtos.SettingsResponse settings = settingsService.getSettings(userId);
        ZoneId zone;
        try {
            zone = ZoneId.of(settings.general().timeZone());
        } catch (Exception e) {
            zone = ZoneId.of("Asia/Kolkata");
        }
        LocalDate targetDate = date != null ? date : LocalDate.now(zone);

        TaskDtos.DayBundleDto dayTasks = taskService.getDay(userId, targetDate);
        RoutineDtos.TemplateDto activeRoutine = routineService.getActiveTemplate(userId);
        QuoteDtos.QuoteDto dailyQuote = quoteService.getDailyQuote(userId, targetDate);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("date", targetDate);
        body.put("timeZone", zone.getId());
        body.put("dailyQuote", dailyQuote);
        body.put("taskSummary", dayTasks.summary());
        body.put("reviewCompleted", dayTasks.review().reviewCompleted());
        body.put("activeRoutine", activeRoutine);
        body.put("targets", settings.targets());
        // Honest zero placeholders for modules built in Phases 3-7 (no fabricated stats)
        GamificationService.StreaksResponse streaks = gamificationService.computeStreaks(userId, targetDate);
        GamificationService.RewardsResponse rewards = gamificationService.syncAndGetRewards(userId);
        Map<String, Object> personalStats = new LinkedHashMap<>();
        personalStats.put("currentStreak", streaks.overallCurrentStreak());
        personalStats.put("totalStars", rewards.totalStars());
        personalStats.put("xp", rewards.totalXp());
        personalStats.put("level", rewards.levelName());
        personalStats.put("javaTopicsCompleted", javaService.countCompletedOn(userId, targetDate));
        personalStats.put("javaTopicsTotalCompleted", javaService.countCompletedTotal(userId));
        personalStats.put("codingProblemsSolved", codingService.countSolvedOn(userId, targetDate));
        personalStats.put("codingProblemsTotalSolved", codingService.countSolvedTotal(userId));
        personalStats.put("waterIntakeMl", healthService.getWaterTotalOn(userId, targetDate));
        personalStats.put("exerciseMinutes", healthService.getExerciseMinutesOn(userId, targetDate));
        personalStats.put("monthlySavings", savingsService.getMonthTotal(userId, targetDate.getYear(), targetDate.getMonthValue()));
        personalStats.put("yearlySavings", savingsService.getYearTotal(userId, targetDate.getYear()));
        body.put("stats", personalStats);
        return ResponseEntity.ok(body);
    }
}
