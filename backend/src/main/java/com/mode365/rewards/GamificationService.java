package com.mode365.rewards;

import com.mode365.health.FitnessLog;
import com.mode365.health.FitnessLogRepository;
import com.mode365.health.WaterLog;
import com.mode365.health.WaterLogRepository;
import com.mode365.learning.CodingProblem;
import com.mode365.learning.CodingProblemRepository;
import com.mode365.learning.LearningTopic;
import com.mode365.learning.LearningTopicRepository;
import com.mode365.savings.SavingsDeposit;
import com.mode365.savings.SavingsDepositRepository;
import com.mode365.settings.SettingsService;
import com.mode365.settings.UserSettings;
import com.mode365.task.DailyPlan;
import com.mode365.task.DailyPlanRepository;
import com.mode365.task.Task;
import com.mode365.task.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class GamificationService {
    private final RewardTransactionRepository rewardRepo;
    private final UserAchievementRepository achRepo;
    private final TaskRepository taskRepo;
    private final DailyPlanRepository planRepo;
    private final LearningTopicRepository topicRepo;
    private final CodingProblemRepository codingRepo;
    private final WaterLogRepository waterRepo;
    private final FitnessLogRepository fitnessRepo;
    private final SavingsDepositRepository depositRepo;
    private final SettingsService settingsService;

    public GamificationService(
            RewardTransactionRepository rewardRepo,
            UserAchievementRepository achRepo,
            TaskRepository taskRepo,
            DailyPlanRepository planRepo,
            LearningTopicRepository topicRepo,
            CodingProblemRepository codingRepo,
            WaterLogRepository waterRepo,
            FitnessLogRepository fitnessRepo,
            SavingsDepositRepository depositRepo,
            SettingsService settingsService
    ) {
        this.rewardRepo = rewardRepo;
        this.achRepo = achRepo;
        this.taskRepo = taskRepo;
        this.planRepo = planRepo;
        this.topicRepo = topicRepo;
        this.codingRepo = codingRepo;
        this.waterRepo = waterRepo;
        this.fitnessRepo = fitnessRepo;
        this.depositRepo = depositRepo;
        this.settingsService = settingsService;
    }

    public record StreakMetricDto(String key, String label, int currentStreak, int longestStreak, int activeDays) {}
    public record HeatmapCellDto(LocalDate date, int count) {}
    public record StreaksResponse(
            int overallCurrentStreak,
            int overallLongestStreak,
            int totalActiveDays,
            double weeklyConsistencyPct,
            double monthlyConsistencyPct,
            List<StreakMetricDto> categories,
            List<HeatmapCellDto> heatmap
    ) {}

    public record RewardTxDto(UUID id, String rewardKey, String sourceType, int starsDelta, int xpDelta, String description, Instant createdAt) {}
    public record RewardsResponse(
            int totalStars,
            int totalXp,
            int levelNumber,
            String levelName,
            int xpIntoLevel,
            int xpForNextLevel,
            List<RewardTxDto> transactions
    ) {}

    public record AchievementDto(
            String key, String title, String description, String icon,
            String condition, int current, int target, boolean unlocked, Instant unlockedAt
    ) {}

    private static final String[] LEVEL_NAMES = {"Beginner", "Explorer", "Consistent", "Achiever", "Master", "Champion"};

    @Transactional
    public RewardsResponse syncAndGetRewards(UUID userId) {
        UserSettings s = settingsService.getOrThrowSettings(userId);
        // Load existing reward rows ONCE to avoid N+1 existsByUserIdAndRewardKey queries in loops
        List<RewardTransaction> existingTx = rewardRepo.findByUserIdOrderByCreatedAtDesc(userId);
        Set<String> existingKeys = existingTx.stream()
                .map(RewardTransaction::getRewardKey)
                .collect(Collectors.toCollection(HashSet::new));
        boolean addedAny = false;

        List<Task> tasks = taskRepo.findByUserIdOrderByTaskDateDescSortOrderAscCreatedAtAsc(userId);
        Map<LocalDate, List<Task>> tasksByDate = tasks.stream().collect(Collectors.groupingBy(Task::getTaskDate));

        for (Task t : tasks) {
            if ("COMPLETED".equals(t.getStatus())) {
                addedAny |= grantOnce(userId, existingKeys, "TASK:" + t.getId(), "TASK", s.getStarsPerTask(), 20, "Completed task: " + t.getTitle());
            }
        }
        for (Map.Entry<LocalDate, List<Task>> e : tasksByDate.entrySet()) {
            if (!e.getValue().isEmpty() && e.getValue().stream().allMatch(t -> "COMPLETED".equals(t.getStatus()))) {
                addedAny |= grantOnce(userId, existingKeys, "ALL_TASKS:" + e.getKey(), "TASK_BONUS", s.getStarsAllTasksBonus(), 25,
                        "Completed all planned tasks on " + e.getKey());
            }
        }

        // Daily reviews
        for (DailyPlan p : planRepo.findByUserIdAndPlanDateBetweenOrderByPlanDateDesc(userId, LocalDate.of(2020, 1, 1), LocalDate.of(2100, 12, 31))) {
            if (p.isReviewCompleted()) {
                addedAny |= grantOnce(userId, existingKeys, "REVIEW:" + p.getPlanDate(), "DAILY_REVIEW", s.getStarsPerDailyReview(), 15,
                        "Completed nightly review on " + p.getPlanDate());
            }
        }

        // Java topics (award per pair completed on same date)
        List<LearningTopic> topics = topicRepo.findByUserIdAndSubjectOrderBySortOrderAscCreatedAtAsc(userId, "JAVA");
        Map<LocalDate, Long> javaByDate = topics.stream()
                .filter(t -> "COMPLETED".equals(t.getStatus()) && t.getDateLearned() != null)
                .collect(Collectors.groupingBy(LearningTopic::getDateLearned, Collectors.counting()));
        for (Map.Entry<LocalDate, Long> entry : javaByDate.entrySet()) {
            LocalDate d = entry.getKey();
            long pairs = entry.getValue() / 2;
            for (long i = 1; i <= pairs; i++) {
                addedAny |= grantOnce(userId, existingKeys, "JAVA_PAIR:" + d + ":" + i, "JAVA", s.getStarsPerJavaPair(), 30,
                        "Completed 2 Java topics on " + d);
            }
        }

        // Coding problems (award per pair solved on same date)
        List<CodingProblem> problems = codingRepo.findByUserIdOrderByAttemptDateDescCreatedAtDesc(userId);
        Map<LocalDate, Long> codingByDate = problems.stream()
                .filter(p -> p.isSolved() && p.getSolvedDate() != null)
                .collect(Collectors.groupingBy(CodingProblem::getSolvedDate, Collectors.counting()));
        for (Map.Entry<LocalDate, Long> entry : codingByDate.entrySet()) {
            LocalDate d = entry.getKey();
            long pairs = entry.getValue() / 2;
            for (long i = 1; i <= pairs; i++) {
                addedAny |= grantOnce(userId, existingKeys, "CODING_PAIR:" + d + ":" + i, "CODING", s.getStarsPerCodingPair(), 30,
                        "Solved 2 coding problems on " + d);
            }
        }

        // Health water target reached
        Map<LocalDate, Integer> waterByDate = new HashMap<>();
        for (WaterLog w : waterRepo.findByUserIdOrderByLogDateDescCreatedAtDesc(userId)) {
            waterByDate.merge(w.getLogDate(), w.getAmountMl(), Integer::sum);
        }
        for (Map.Entry<LocalDate, Integer> entry : waterByDate.entrySet()) {
            if (entry.getValue() >= s.getWaterTargetMl()) {
                addedAny |= grantOnce(userId, existingKeys, "WATER_GOAL:" + entry.getKey(), "HEALTH", s.getStarsPerHealthTarget(), 15,
                        "Reached " + s.getWaterTargetMl() + " ml water target on " + entry.getKey());
            }
        }

        // Monthly savings target achieved
        Map<String, BigDecimal> savingsByYm = new HashMap<>();
        for (SavingsDeposit dep : depositRepo.findByUserIdOrderByDepositDateDescCreatedAtDesc(userId)) {
            String key = String.format("%04d-%02d", dep.getDepositYear(), dep.getDepositMonth());
            savingsByYm.merge(key, dep.getAmount(), BigDecimal::add);
        }
        BigDecimal monthlyTarget = s.getMonthlySavingsTarget();
        if (monthlyTarget.compareTo(BigDecimal.ZERO) > 0) {
            for (Map.Entry<String, BigDecimal> entry : savingsByYm.entrySet()) {
                if (entry.getValue().compareTo(monthlyTarget) >= 0) {
                    addedAny |= grantOnce(userId, existingKeys, "SAVINGS_MONTH:" + entry.getKey(), "SAVINGS", s.getStarsMonthlySavings(), 50,
                            "Achieved monthly savings target for " + entry.getKey());
                }
            }
        }

        List<RewardTransaction> allTx = addedAny
                ? rewardRepo.findByUserIdOrderByCreatedAtDesc(userId)
                : existingTx;
        int totalStars = allTx.stream().mapToInt(RewardTransaction::getStarsDelta).sum();
        int totalXp = allTx.stream().mapToInt(RewardTransaction::getXpDelta).sum();
        int mult = Math.max(10, s.getXpLevelMultiplier());
        int levelNum = (totalXp / mult) + 1;
        String levelName = LEVEL_NAMES[Math.min(LEVEL_NAMES.length - 1, (levelNum - 1) / 2)];
        int xpInto = totalXp % mult;

        List<RewardTxDto> dtos = allTx.stream().map(r -> new RewardTxDto(
                r.getId(), r.getRewardKey(), r.getSourceType(), r.getStarsDelta(), r.getXpDelta(), r.getDescription(), r.getCreatedAt()
        )).toList();
        return new RewardsResponse(totalStars, totalXp, levelNum, levelName, xpInto, mult, dtos);
    }

    @Transactional
    public RewardsResponse reverseReward(UUID userId, UUID txId) {
        RewardTransaction orig = rewardRepo.findById(txId)
                .filter(r -> userId.equals(r.getUserId()))
                .orElseThrow(() -> com.mode365.common.ApiException.notFound("Reward transaction not found."));
        if ("REVERSAL".equals(orig.getSourceType())) {
            throw com.mode365.common.ApiException.badRequest("A reversal entry cannot be reversed again.");
        }
        String revKey = "REV:" + orig.getId();
        if (rewardRepo.existsByUserIdAndRewardKey(userId, revKey)) {
            throw com.mode365.common.ApiException.conflict("This reward transaction has already been reversed.");
        }
        RewardTransaction rev = new RewardTransaction();
        rev.setUserId(userId);
        rev.setRewardKey(revKey);
        rev.setSourceType("REVERSAL");
        rev.setStarsDelta(-orig.getStarsDelta());
        rev.setXpDelta(-orig.getXpDelta());
        rev.setDescription("Reversed: " + orig.getDescription());
        rewardRepo.save(rev);
        return syncAndGetRewards(userId);
    }

    private boolean grantOnce(UUID userId, Set<String> existingKeys, String key, String source, int stars, int xp, String desc) {
        if (stars == 0 && xp == 0) return false;
        if (existingKeys.contains(key)) return false;
        RewardTransaction tx = new RewardTransaction();
        tx.setUserId(userId);
        tx.setRewardKey(key);
        tx.setSourceType(source);
        tx.setStarsDelta(stars);
        tx.setXpDelta(xp);
        tx.setDescription(desc);
        rewardRepo.save(tx);
        existingKeys.add(key);
        return true;
    }

    @Transactional(readOnly = true)
    public StreaksResponse computeStreaks(UUID userId, LocalDate today) {
        UserSettings s = settingsService.getOrThrowSettings(userId);
        Set<LocalDate> taskDays = taskRepo.findByUserIdOrderByTaskDateDescSortOrderAscCreatedAtAsc(userId).stream()
                .filter(t -> "COMPLETED".equals(t.getStatus())).map(Task::getTaskDate).collect(Collectors.toSet());
        Set<LocalDate> javaDays = topicRepo.findByUserIdAndSubjectOrderBySortOrderAscCreatedAtAsc(userId, "JAVA").stream()
                .filter(t -> "COMPLETED".equals(t.getStatus()) && t.getDateLearned() != null)
                .map(LearningTopic::getDateLearned).collect(Collectors.toSet());
        Set<LocalDate> codingDays = codingRepo.findByUserIdOrderByAttemptDateDescCreatedAtDesc(userId).stream()
                .filter(p -> p.isSolved() && p.getSolvedDate() != null)
                .map(CodingProblem::getSolvedDate).collect(Collectors.toSet());

        Map<LocalDate, Integer> waterByDate = new HashMap<>();
        for (WaterLog w : waterRepo.findByUserIdOrderByLogDateDescCreatedAtDesc(userId)) {
            waterByDate.merge(w.getLogDate(), w.getAmountMl(), Integer::sum);
        }
        Set<LocalDate> healthDays = new HashSet<>();
        waterByDate.forEach((d, ml) -> { if (ml >= s.getWaterTargetMl()) healthDays.add(d); });
        for (FitnessLog f : fitnessRepo.findByUserIdOrderByLogDateDescCreatedAtDesc(userId)) healthDays.add(f.getLogDate());

        Set<LocalDate> overallDays = new HashSet<>();
        overallDays.addAll(taskDays);
        overallDays.addAll(javaDays);
        overallDays.addAll(codingDays);
        overallDays.addAll(healthDays);

        Map<LocalDate, Integer> dayActivityCounts = new HashMap<>();
        for (LocalDate d : taskDays) dayActivityCounts.merge(d, 1, Integer::sum);
        for (LocalDate d : javaDays) dayActivityCounts.merge(d, 1, Integer::sum);
        for (LocalDate d : codingDays) dayActivityCounts.merge(d, 1, Integer::sum);
        for (LocalDate d : healthDays) dayActivityCounts.merge(d, 1, Integer::sum);

        int[] ov = calcStreak(overallDays, today);
        int[] tk = calcStreak(taskDays, today);
        int[] jv = calcStreak(javaDays, today);
        int[] cd = calcStreak(codingDays, today);
        int[] hl = calcStreak(healthDays, today);

        long weekActive = overallDays.stream().filter(d -> !d.isBefore(today.minusDays(6)) && !d.isAfter(today)).count();
        long monthActive = overallDays.stream().filter(d -> !d.isBefore(today.minusDays(29)) && !d.isAfter(today)).count();

        List<HeatmapCellDto> heatmap = new ArrayList<>();
        for (int i = 83; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            heatmap.add(new HeatmapCellDto(d, dayActivityCounts.getOrDefault(d, 0)));
        }

        return new StreaksResponse(
                ov[0], ov[1], overallDays.size(),
                Math.round((weekActive * 1000.0) / 7) / 10.0,
                Math.round((monthActive * 1000.0) / 30) / 10.0,
                List.of(
                        new StreakMetricDto("TASKS", "Daily Tasks", tk[0], tk[1], taskDays.size()),
                        new StreakMetricDto("JAVA", "Java Learning", jv[0], jv[1], javaDays.size()),
                        new StreakMetricDto("CODING", "Coding Practice", cd[0], cd[1], codingDays.size()),
                        new StreakMetricDto("HEALTH", "Health Habits", hl[0], hl[1], healthDays.size())
                ),
                heatmap
        );
    }

    private int[] calcStreak(Set<LocalDate> activeDates, LocalDate today) {
        if (activeDates.isEmpty()) return new int[]{0, 0};
        int current = 0;
        LocalDate cursor = activeDates.contains(today) ? today : today.minusDays(1);
        while (activeDates.contains(cursor)) {
            current++;
            cursor = cursor.minusDays(1);
        }
        List<LocalDate> sorted = activeDates.stream().sorted().toList();
        int longest = 1, run = 1;
        for (int i = 1; i < sorted.size(); i++) {
            if (sorted.get(i).equals(sorted.get(i - 1).plusDays(1))) {
                run++;
                longest = Math.max(longest, run);
            } else {
                run = 1;
            }
        }
        return new int[]{current, Math.max(longest, current)};
    }

    @Transactional
    public List<AchievementDto> syncAndGetAchievements(UUID userId, LocalDate today) {
        UserSettings s = settingsService.getOrThrowSettings(userId);
        int completedTasks = (int) taskRepo.countByUserIdAndStatus(userId, "COMPLETED");
        int javaDone = (int) topicRepo.countByUserIdAndSubjectAndStatus(userId, "JAVA", "COMPLETED");
        int codingDone = (int) codingRepo.countByUserIdAndSolvedTrue(userId);
        StreaksResponse st = computeStreaks(userId, today);

        Map<LocalDate, Integer> waterByDate = new HashMap<>();
        for (WaterLog w : waterRepo.findByUserIdOrderByLogDateDescCreatedAtDesc(userId)) {
            waterByDate.merge(w.getLogDate(), w.getAmountMl(), Integer::sum);
        }
        int maxWater = waterByDate.values().stream().mapToInt(Integer::intValue).max().orElse(0);

        List<SavingsDeposit> deps = depositRepo.findByUserIdOrderByDepositDateDescCreatedAtDesc(userId);
        int totalSaved = deps.stream().map(SavingsDeposit::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add).intValue();
        Map<String, BigDecimal> savingsByYm = new HashMap<>();
        for (SavingsDeposit d : deps) {
            savingsByYm.merge(d.getDepositYear() + "-" + d.getDepositMonth(), d.getAmount(), BigDecimal::add);
        }
        boolean anyMonthTargetMet = s.getMonthlySavingsTarget().compareTo(BigDecimal.ZERO) > 0 &&
                savingsByYm.values().stream().anyMatch(v -> v.compareTo(s.getMonthlySavingsTarget()) >= 0);

        int javaActiveDays = st.categories().stream().filter(c -> "JAVA".equals(c.key())).findFirst().map(StreakMetricDto::activeDays).orElse(0);

        Map<String, Instant> existing = achRepo.findByUserId(userId).stream()
                .collect(Collectors.toMap(UserAchievement::getAchievementKey, UserAchievement::getUnlockedAt));

        List<AchievementDto> result = new ArrayList<>();
        result.add(eval(userId, existing, "FIRST_TASK", "First Task Completed", "Complete your very first manual task.", "checkSquare", "1 completed task", completedTasks, 1));
        result.add(eval(userId, existing, "JAVA_10", "10 Java Topics Completed", "Master 10 topics on your Java roadmap.", "coffee", "10 Java topics", javaDone, 10));
        result.add(eval(userId, existing, "CODING_50", "50 Coding Problems Solved", "Solve 50 coding problems across platforms.", "code", "50 solved problems", codingDone, 50));
        result.add(eval(userId, existing, "STREAK_7", "7-Day Streak", "Stay active for 7 consecutive days.", "flame", "7-day overall streak", st.overallLongestStreak(), 7));
        result.add(eval(userId, existing, "HYDRATION_HERO", "Hydration Hero", "Hit 4,000 ml of water in a single day.", "droplet", "4,000 ml in one day", maxWater, 4000));
        result.add(eval(userId, existing, "FIRST_500", "First ₹500 Saved", "Save your first ₹500 in real deposits.", "piggyBank", "₹500 total saved", totalSaved, 500));
        result.add(eval(userId, existing, "MONTH_SAVINGS", "Monthly Savings Target Achieved", "Reach your monthly savings target in any month.", "wallet", "1 month at target", anyMonthTargetMet ? 1 : 0, 1));
        result.add(eval(userId, existing, "LEARN_30", "30-Day Learning Milestone", "Complete Java topics on 30 different days.", "bookOpen", "30 Java learning days", javaActiveDays, 30));
        result.add(eval(userId, existing, "CHAMPION_2027", "2027 Year Champion", "Maintain consistency across 365 active days.", "trophy", "365 active days", st.totalActiveDays(), 365));
        return result;
    }

    private AchievementDto eval(UUID userId, Map<String, Instant> existing, String key, String title, String desc,
                                String icon, String cond, int current, int target) {
        Instant unlockedAt = existing.get(key);
        boolean unlocked = unlockedAt != null || current >= target;
        if (unlocked && unlockedAt == null) {
            UserAchievement ua = new UserAchievement();
            ua.setUserId(userId);
            ua.setAchievementKey(key);
            ua.setUnlockedAt(Instant.now());
            unlockedAt = achRepo.save(ua).getUnlockedAt();
        }
        return new AchievementDto(key, title, desc, icon, cond, Math.min(current, target), target, unlocked, unlockedAt);
    }
}
