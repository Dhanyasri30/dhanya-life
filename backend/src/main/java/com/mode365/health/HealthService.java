package com.mode365.health;

import com.mode365.common.ApiException;
import com.mode365.settings.SettingsService;
import com.mode365.settings.UserSettings;
import com.mode365.trash.TrashService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
public class HealthService {
    private final WaterLogRepository waterRepo;
    private final FitnessLogRepository fitnessRepo;
    private final SleepLogRepository sleepRepo;
    private final WeightLogRepository weightRepo;
    private final MealLogRepository mealRepo;
    private final MoodLogRepository moodRepo;
    private final SettingsService settingsService;
    private final TrashService trashService;

    public HealthService(
            WaterLogRepository waterRepo,
            FitnessLogRepository fitnessRepo,
            SleepLogRepository sleepRepo,
            WeightLogRepository weightRepo,
            MealLogRepository mealRepo,
            MoodLogRepository moodRepo,
            SettingsService settingsService,
            TrashService trashService
    ) {
        this.waterRepo = waterRepo;
        this.fitnessRepo = fitnessRepo;
        this.sleepRepo = sleepRepo;
        this.weightRepo = weightRepo;
        this.mealRepo = mealRepo;
        this.moodRepo = moodRepo;
        this.settingsService = settingsService;
        this.trashService = trashService;
    }

    // --- WATER ---
    @Transactional(readOnly = true)
    public HealthDtos.WaterDayResponse getWaterDay(UUID userId, LocalDate date, int trendDays) {
        UserSettings s = settingsService.getOrThrowSettings(userId);
        int target = s.getWaterTargetMl();
        List<WaterLog> logs = waterRepo.findByUserIdAndLogDateOrderByCreatedAtAsc(userId, date);
        int total = logs.stream().mapToInt(WaterLog::getAmountMl).sum();
        int remaining = Math.max(0, target - total);

        int days = Math.max(1, Math.min(31, trendDays));
        LocalDate start = date.minusDays(days - 1L);
        List<WaterLog> rangeLogs = waterRepo.findByUserIdAndLogDateBetweenOrderByLogDateAscCreatedAtAsc(userId, start, date);
        Map<LocalDate, Integer> totals = new LinkedHashMap<>();
        for (int i = 0; i < days; i++) {
            totals.put(start.plusDays(i), 0);
        }
        for (WaterLog w : rangeLogs) {
            totals.merge(w.getLogDate(), w.getAmountMl(), Integer::sum);
        }
        List<HealthDtos.DailyWaterPoint> trend = totals.entrySet().stream()
                .map(e -> new HealthDtos.DailyWaterPoint(e.getKey(), e.getValue())).toList();

        return new HealthDtos.WaterDayResponse(date, target, total, remaining, logs.stream().map(HealthDtos.WaterDto::from).toList(), trend);
    }

    @Transactional
    public HealthDtos.WaterDto addWater(UUID userId, HealthDtos.WaterRequest req) {
        WaterLog w = new WaterLog();
        w.setUserId(userId);
        w.setLogDate(req.logDate());
        w.setAmountMl(req.amountMl());
        w.setLoggedTime(blankToNull(req.loggedTime()));
        w.setNotes(trimOrEmpty(req.notes()));
        return HealthDtos.WaterDto.from(waterRepo.save(w));
    }

    @Transactional
    public HealthDtos.WaterDto updateWater(UUID userId, UUID id, HealthDtos.WaterRequest req) {
        WaterLog w = waterRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Water log not found."));
        w.setLogDate(req.logDate());
        w.setAmountMl(req.amountMl());
        w.setLoggedTime(blankToNull(req.loggedTime()));
        w.setNotes(trimOrEmpty(req.notes()));
        return HealthDtos.WaterDto.from(waterRepo.save(w));
    }

    @Transactional
    public void deleteWater(UUID userId, UUID id) {
        WaterLog w = waterRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Water log not found."));
        trashService.snapshot(userId, "WATER_LOG", w.getId(), w.getAmountMl() + " ml water", w.getLogDate().toString(), w);
        waterRepo.delete(w);
    }

    @Transactional(readOnly = true)
    public int getWaterTotalOn(UUID userId, LocalDate date) {
        return waterRepo.findByUserIdAndLogDateOrderByCreatedAtAsc(userId, date).stream().mapToInt(WaterLog::getAmountMl).sum();
    }

    // --- FITNESS ---
    @Transactional(readOnly = true)
    public List<HealthDtos.FitnessDto> listFitness(UUID userId) {
        return fitnessRepo.findByUserIdOrderByLogDateDescCreatedAtDesc(userId).stream().map(HealthDtos.FitnessDto::from).toList();
    }

    @Transactional
    public HealthDtos.FitnessDto addFitness(UUID userId, HealthDtos.FitnessRequest req) {
        FitnessLog f = new FitnessLog();
        f.setUserId(userId);
        applyFitness(f, req);
        return HealthDtos.FitnessDto.from(fitnessRepo.save(f));
    }

    @Transactional
    public HealthDtos.FitnessDto updateFitness(UUID userId, UUID id, HealthDtos.FitnessRequest req) {
        FitnessLog f = fitnessRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Fitness log not found."));
        applyFitness(f, req);
        return HealthDtos.FitnessDto.from(fitnessRepo.save(f));
    }

    @Transactional
    public void deleteFitness(UUID userId, UUID id) {
        FitnessLog f = fitnessRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Fitness log not found."));
        trashService.snapshot(userId, "FITNESS_LOG", f.getId(), f.getExerciseType(), f.getLogDate() + " · " + f.getDurationMinutes() + " min", f);
        fitnessRepo.delete(f);
    }

    @Transactional(readOnly = true)
    public int getExerciseMinutesOn(UUID userId, LocalDate date) {
        return fitnessRepo.findByUserIdAndLogDateOrderByCreatedAtDesc(userId, date).stream()
                .mapToInt(f -> Math.max(f.getDurationMinutes(), f.getWalkingMinutes()))
                .sum();
    }

    private void applyFitness(FitnessLog f, HealthDtos.FitnessRequest req) {
        f.setLogDate(req.logDate());
        f.setSteps(req.steps());
        f.setWalkingMinutes(req.walkingMinutes());
        f.setExerciseType(req.exerciseType().trim());
        f.setDurationMinutes(req.durationMinutes());
        f.setNotes(trimOrEmpty(req.notes()));
    }

    // --- SLEEP ---
    @Transactional(readOnly = true)
    public List<HealthDtos.SleepDto> listSleep(UUID userId) {
        return sleepRepo.findByUserIdOrderBySleepDateDescCreatedAtDesc(userId).stream().map(HealthDtos.SleepDto::from).toList();
    }

    @Transactional
    public HealthDtos.SleepDto addSleep(UUID userId, HealthDtos.SleepRequest req) {
        SleepLog s = new SleepLog();
        s.setUserId(userId);
        applySleep(s, req);
        return HealthDtos.SleepDto.from(sleepRepo.save(s));
    }

    @Transactional
    public HealthDtos.SleepDto updateSleep(UUID userId, UUID id, HealthDtos.SleepRequest req) {
        SleepLog s = sleepRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Sleep log not found."));
        applySleep(s, req);
        return HealthDtos.SleepDto.from(sleepRepo.save(s));
    }

    @Transactional
    public void deleteSleep(UUID userId, UUID id) {
        SleepLog s = sleepRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Sleep log not found."));
        trashService.snapshot(userId, "SLEEP_LOG", s.getId(), "Sleep (" + s.getDurationHours() + "h)", s.getSleepDate() + " · " + s.getQuality(), s);
        sleepRepo.delete(s);
    }

    private void applySleep(SleepLog s, HealthDtos.SleepRequest req) {
        s.setSleepDate(req.sleepDate());
        s.setBedtime(req.bedtime());
        s.setWakeTime(req.wakeTime());
        s.setDurationHours(calculateSleepHours(req.bedtime(), req.wakeTime()));
        s.setQuality(req.quality());
        s.setNotes(trimOrEmpty(req.notes()));
    }

    public static BigDecimal calculateSleepHours(String bed, String wake) {
        int bMin = toMinutes(bed);
        int wMin = toMinutes(wake);
        int diff = wMin - bMin;
        if (diff <= 0) diff += 24 * 60;
        return BigDecimal.valueOf(diff).divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);
    }

    private static int toMinutes(String hhmm) {
        String[] p = hhmm.split(":");
        return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
    }

    // --- WEIGHT ---
    @Transactional(readOnly = true)
    public HealthDtos.WeightSummaryResponse getWeightSummary(UUID userId) {
        UserSettings s = settingsService.getOrThrowSettings(userId);
        List<WeightLog> list = weightRepo.findByUserIdOrderByLogDateAscCreatedAtAsc(userId);
        BigDecimal current = list.isEmpty() ? null : list.get(list.size() - 1).getWeightKg();
        BigDecimal previous = list.size() < 2 ? null : list.get(list.size() - 2).getWeightKg();
        BigDecimal delta = (current != null && previous != null) ? current.subtract(previous) : null;
        return new HealthDtos.WeightSummaryResponse(
                current, previous, delta, s.getTargetWeightKg(),
                list.stream().map(HealthDtos.WeightDto::from).toList()
        );
    }

    @Transactional
    public HealthDtos.WeightDto addWeight(UUID userId, HealthDtos.WeightRequest req) {
        WeightLog w = new WeightLog();
        w.setUserId(userId);
        w.setLogDate(req.logDate());
        w.setWeightKg(req.weightKg());
        w.setNotes(trimOrEmpty(req.notes()));
        return HealthDtos.WeightDto.from(weightRepo.save(w));
    }

    @Transactional
    public HealthDtos.WeightDto updateWeight(UUID userId, UUID id, HealthDtos.WeightRequest req) {
        WeightLog w = weightRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Weight log not found."));
        w.setLogDate(req.logDate());
        w.setWeightKg(req.weightKg());
        w.setNotes(trimOrEmpty(req.notes()));
        return HealthDtos.WeightDto.from(weightRepo.save(w));
    }

    @Transactional
    public void deleteWeight(UUID userId, UUID id) {
        WeightLog w = weightRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Weight log not found."));
        trashService.snapshot(userId, "WEIGHT_LOG", w.getId(), w.getWeightKg() + " kg", w.getLogDate().toString(), w);
        weightRepo.delete(w);
    }

    // --- NUTRITION ---
    @Transactional(readOnly = true)
    public List<HealthDtos.MealDto> listMeals(UUID userId, LocalDate date) {
        List<MealLog> logs = date != null
                ? mealRepo.findByUserIdAndLogDateOrderByCreatedAtAsc(userId, date)
                : mealRepo.findByUserIdOrderByLogDateDescCreatedAtDesc(userId);
        return logs.stream().map(HealthDtos.MealDto::from).toList();
    }

    @Transactional
    public HealthDtos.MealDto addMeal(UUID userId, HealthDtos.MealRequest req) {
        MealLog m = new MealLog();
        m.setUserId(userId);
        m.setLogDate(req.logDate());
        m.setMealType(req.mealType());
        m.setDescription(req.description().trim());
        m.setCalories(req.calories());
        m.setNotes(trimOrEmpty(req.notes()));
        return HealthDtos.MealDto.from(mealRepo.save(m));
    }

    @Transactional
    public HealthDtos.MealDto updateMeal(UUID userId, UUID id, HealthDtos.MealRequest req) {
        MealLog m = mealRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Meal log not found."));
        m.setLogDate(req.logDate());
        m.setMealType(req.mealType());
        m.setDescription(req.description().trim());
        m.setCalories(req.calories());
        m.setNotes(trimOrEmpty(req.notes()));
        return HealthDtos.MealDto.from(mealRepo.save(m));
    }

    @Transactional
    public void deleteMeal(UUID userId, UUID id) {
        MealLog m = mealRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Meal log not found."));
        trashService.snapshot(userId, "MEAL_LOG", m.getId(), m.getMealType() + ": " + m.getDescription(), m.getLogDate().toString(), m);
        mealRepo.delete(m);
    }

    // --- MOOD ---
    @Transactional(readOnly = true)
    public List<HealthDtos.MoodDto> listMoods(UUID userId) {
        return moodRepo.findByUserIdOrderByLogDateDesc(userId).stream().map(HealthDtos.MoodDto::from).toList();
    }

    @Transactional
    public HealthDtos.MoodDto upsertMood(UUID userId, HealthDtos.MoodRequest req) {
        MoodLog m = moodRepo.findByUserIdAndLogDate(userId, req.logDate())
                .orElseGet(() -> {
                    MoodLog n = new MoodLog();
                    n.setUserId(userId);
                    n.setLogDate(req.logDate());
                    return n;
                });
        m.setMood(req.mood());
        m.setNotes(trimOrEmpty(req.notes()));
        return HealthDtos.MoodDto.from(moodRepo.save(m));
    }

    @Transactional
    public void deleteMood(UUID userId, UUID id) {
        MoodLog m = moodRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Mood log not found."));
        trashService.snapshot(userId, "MOOD_LOG", m.getId(), "Mood: " + m.getMood(), m.getLogDate().toString(), m);
        moodRepo.delete(m);
    }

    // Export helpers
    @Transactional(readOnly = true)
    public Map<String, Object> exportAll(UUID userId) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("waterLogs", waterRepo.findByUserIdOrderByLogDateDescCreatedAtDesc(userId).stream().map(HealthDtos.WaterDto::from).toList());
        m.put("fitnessLogs", listFitness(userId));
        m.put("sleepLogs", listSleep(userId));
        m.put("weightLogs", weightRepo.findByUserIdOrderByLogDateAscCreatedAtAsc(userId).stream().map(HealthDtos.WeightDto::from).toList());
        m.put("mealLogs", listMeals(userId, null));
        m.put("moodLogs", listMoods(userId));
        return m;
    }

    private String blankToNull(String s) { return (s == null || s.isBlank()) ? null : s.trim(); }
    private String trimOrEmpty(String s) { return s == null ? "" : s.trim(); }
}
