package com.mode365.rewards;

import com.mode365.learning.CodingProblemRepository;
import com.mode365.learning.LearningTopicRepository;
import com.mode365.personal.GoalRepository;
import com.mode365.savings.SavingsService;
import com.mode365.security.UserPrincipal;
import com.mode365.task.TaskRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/growth-tree")
public class GrowthTreeController {
    private final TaskRepository taskRepo;
    private final LearningTopicRepository topicRepo;
    private final CodingProblemRepository codingRepo;
    private final GoalRepository goalRepo;
    private final SavingsService savingsService;
    private final GamificationService gamificationService;

    public GrowthTreeController(
            TaskRepository taskRepo,
            LearningTopicRepository topicRepo,
            CodingProblemRepository codingRepo,
            GoalRepository goalRepo,
            SavingsService savingsService,
            GamificationService gamificationService
    ) {
        this.taskRepo = taskRepo;
        this.topicRepo = topicRepo;
        this.codingRepo = codingRepo;
        this.goalRepo = goalRepo;
        this.savingsService = savingsService;
        this.gamificationService = gamificationService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getTree(@AuthenticationPrincipal UserPrincipal p) {
        UUID userId = p.getId();
        LocalDate today = LocalDate.now();

        long tasksDone = taskRepo.countByUserIdAndStatus(userId, "COMPLETED");
        long javaDone = topicRepo.countByUserIdAndSubjectAndStatus(userId, "JAVA", "COMPLETED");
        long codingDone = codingRepo.countByUserIdAndSolvedTrue(userId);
        long goalsDone = goalRepo.countByUserIdAndStatus(userId, "COMPLETED");
        BigDecimal totalSaved = savingsService.getYearTotal(userId, 2027).add(savingsService.getYearTotal(userId, today.getYear() == 2027 ? 2026 : today.getYear()));
        GamificationService.StreaksResponse streaks = gamificationService.computeStreaks(userId, today);
        long unlockedAch = gamificationService.syncAndGetAchievements(userId, today).stream().filter(GamificationService.AchievementDto::unlocked).count();

        int ptsTasks = (int) tasksDone * 4;
        int ptsJava = (int) javaDone * 15;
        int ptsCoding = (int) codingDone * 12;
        int ptsActive = streaks.totalActiveDays() * 10;
        int ptsSavings = totalSaved.intValue() / 20; // ₹100 = 5 pts
        int ptsGoals = (int) goalsDone * 40;
        int ptsAch = (int) unlockedAch * 25;
        int totalScore = ptsTasks + ptsJava + ptsCoding + ptsActive + ptsSavings + ptsGoals + ptsAch;

        int stageNum;
        String stageName;
        int stageMin, stageNext;
        if (totalScore < 50) { stageNum = 1; stageName = "Seed"; stageMin = 0; stageNext = 50; }
        else if (totalScore < 150) { stageNum = 2; stageName = "Sprout"; stageMin = 50; stageNext = 150; }
        else if (totalScore < 350) { stageNum = 3; stageName = "Young Tree"; stageMin = 150; stageNext = 350; }
        else if (totalScore < 700) { stageNum = 4; stageName = "Growing Tree"; stageMin = 350; stageNext = 700; }
        else { stageNum = 5; stageName = "Full Tree"; stageMin = 700; stageNext = 700; }

        double pctToNext = stageNum == 5 ? 100.0 : Math.min(100.0, Math.round(((totalScore - stageMin) * 1000.0) / (stageNext - stageMin)) / 10.0);

        Map<String, Object> breakdown = new LinkedHashMap<>();
        breakdown.put("completedTasks", Map.of("count", tasksDone, "points", ptsTasks));
        breakdown.put("javaTopics", Map.of("count", javaDone, "points", ptsJava));
        breakdown.put("codingProblems", Map.of("count", codingDone, "points", ptsCoding));
        breakdown.put("activeDays", Map.of("count", streaks.totalActiveDays(), "points", ptsActive));
        breakdown.put("savings", Map.of("amount", totalSaved, "points", ptsSavings));
        breakdown.put("completedGoals", Map.of("count", goalsDone, "points", ptsGoals));
        breakdown.put("achievements", Map.of("count", unlockedAch, "points", ptsAch));

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("stageNumber", stageNum);
        body.put("stageName", stageName);
        body.put("totalScore", totalScore);
        body.put("stageMinPoints", stageMin);
        body.put("nextStagePoints", stageNext);
        body.put("progressToNextPct", pctToNext);
        body.put("breakdown", breakdown);
        return ResponseEntity.ok(body);
    }
}
