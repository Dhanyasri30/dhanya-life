package com.mode365.common;

import com.mode365.finance.FinanceService;
import com.mode365.health.HealthService;
import com.mode365.learning.CodingPracticeService;
import com.mode365.learning.JavaLearningService;
import com.mode365.memories.MemoryService;
import com.mode365.personal.PersonalService;
import com.mode365.savings.SavingsService;
import com.mode365.motivation.QuoteService;
import com.mode365.routine.RoutineService;
import com.mode365.security.UserPrincipal;
import com.mode365.settings.SettingsDtos;
import com.mode365.settings.SettingsService;
import com.mode365.task.TaskService;
import com.mode365.user.UserDtos;
import com.mode365.user.UserService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/export")
public class ExportController {
    private final UserService userService;
    private final SettingsService settingsService;
    private final TaskService taskService;
    private final RoutineService routineService;
    private final QuoteService quoteService;
    private final JavaLearningService javaService;
    private final CodingPracticeService codingService;
    private final HealthService healthService;
    private final FinanceService financeService;
    private final SavingsService savingsService;
    private final PersonalService personalService;
    private final MemoryService memoryService;

    public ExportController(
            UserService userService,
            SettingsService settingsService,
            TaskService taskService,
            RoutineService routineService,
            QuoteService quoteService,
            JavaLearningService javaService,
            CodingPracticeService codingService,
            HealthService healthService,
            FinanceService financeService,
            SavingsService savingsService,
            PersonalService personalService,
            MemoryService memoryService
    ) {
        this.userService = userService;
        this.settingsService = settingsService;
        this.taskService = taskService;
        this.routineService = routineService;
        this.quoteService = quoteService;
        this.javaService = javaService;
        this.codingService = codingService;
        this.healthService = healthService;
        this.financeService = financeService;
        this.savingsService = savingsService;
        this.personalService = personalService;
        this.memoryService = memoryService;
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> exportPersonalData(@AuthenticationPrincipal UserPrincipal principal) {
        UUID userId = principal.getId();
        UserDtos.UserProfileDto profile = UserDtos.UserProfileDto.from(userService.getOrThrow(userId));
        SettingsDtos.SettingsResponse settings = settingsService.getSettings(userId);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("application", "365 MODE");
        payload.put("exportVersion", "1.6");
        payload.put("phase", "Memories & Moments");
        payload.put("exportedAt", Instant.now().toString());
        payload.put("profile", profile);
        payload.put("settings", settings);
        payload.put("routineTemplates", routineService.listTemplates(userId));
        payload.put("taskCategories", taskService.listCategories(userId));
        payload.put("tasks", taskService.getAllForExport(userId));
        payload.put("quoteHistory", quoteService.getHistory(userId));
        payload.put("javaTopics", javaService.listTopics(userId, java.time.LocalDate.now()).topics());
        payload.put("javaSessions", javaService.listSessions(userId));
        payload.put("codingProblems", codingService.listProblems(userId, java.time.LocalDate.now()).problems());
        payload.put("health", healthService.exportAll(userId));
        payload.put("finance", financeService.exportAll(userId));
        payload.put("savingsDeposits", savingsService.exportAll(userId));
        payload.put("personal", personalService.exportAll(userId));
        payload.put("memories", memoryService.exportMetadata(userId));

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"365-mode-backup.json\"")
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload);
    }
}
