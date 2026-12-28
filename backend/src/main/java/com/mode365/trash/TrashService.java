package com.mode365.trash;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mode365.common.ApiException;
import com.mode365.finance.FinanceTransaction;
import com.mode365.finance.FinanceTransactionRepository;
import com.mode365.health.*;
import com.mode365.learning.CodingProblem;
import com.mode365.learning.CodingProblemRepository;
import com.mode365.learning.LearningTopic;
import com.mode365.learning.LearningTopicRepository;
import com.mode365.memories.*;
import com.mode365.motivation.MotivationalQuote;
import com.mode365.motivation.MotivationalQuoteRepository;
import com.mode365.personal.*;
import com.mode365.savings.SavingsDeposit;
import com.mode365.savings.SavingsDepositRepository;
import com.mode365.task.Task;
import com.mode365.task.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class TrashService {
    private final DeletedItemRepository trashRepo;
    private final ObjectMapper objectMapper;
    private final TaskRepository taskRepo;
    private final JournalEntryRepository journalRepo;
    private final CalendarEventRepository eventRepo;
    private final GoalRepository goalRepo;
    private final HabitRepository habitRepo;
    private final WaterLogRepository waterRepo;
    private final FitnessLogRepository fitnessRepo;
    private final SleepLogRepository sleepRepo;
    private final WeightLogRepository weightRepo;
    private final MealLogRepository mealRepo;
    private final MoodLogRepository moodRepo;
    private final FinanceTransactionRepository txRepo;
    private final SavingsDepositRepository depositRepo;
    private final MotivationalQuoteRepository quoteRepo;
    private final LearningTopicRepository topicRepo;
    private final CodingProblemRepository codingRepo;
    private final MemoryRepository memoryRepo;
    private final MemoryPhotoRepository memoryPhotoRepo;
    private final PhotoStorageService photoStorageService;

    public TrashService(
            DeletedItemRepository trashRepo,
            ObjectMapper objectMapper,
            TaskRepository taskRepo,
            JournalEntryRepository journalRepo,
            CalendarEventRepository eventRepo,
            GoalRepository goalRepo,
            HabitRepository habitRepo,
            WaterLogRepository waterRepo,
            FitnessLogRepository fitnessRepo,
            SleepLogRepository sleepRepo,
            WeightLogRepository weightRepo,
            MealLogRepository mealRepo,
            MoodLogRepository moodRepo,
            FinanceTransactionRepository txRepo,
            SavingsDepositRepository depositRepo,
            MotivationalQuoteRepository quoteRepo,
            LearningTopicRepository topicRepo,
            CodingProblemRepository codingRepo,
            MemoryRepository memoryRepo,
            MemoryPhotoRepository memoryPhotoRepo,
            PhotoStorageService photoStorageService
    ) {
        this.trashRepo = trashRepo;
        this.objectMapper = objectMapper;
        this.taskRepo = taskRepo;
        this.journalRepo = journalRepo;
        this.eventRepo = eventRepo;
        this.goalRepo = goalRepo;
        this.habitRepo = habitRepo;
        this.waterRepo = waterRepo;
        this.fitnessRepo = fitnessRepo;
        this.sleepRepo = sleepRepo;
        this.weightRepo = weightRepo;
        this.mealRepo = mealRepo;
        this.moodRepo = moodRepo;
        this.txRepo = txRepo;
        this.depositRepo = depositRepo;
        this.quoteRepo = quoteRepo;
        this.topicRepo = topicRepo;
        this.codingRepo = codingRepo;
        this.memoryRepo = memoryRepo;
        this.memoryPhotoRepo = memoryPhotoRepo;
        this.photoStorageService = photoStorageService;
    }

    public record TrashItemDto(
            UUID id, String entityType, UUID originalId,
            String title, String summary, Instant deletedAt, Instant expiresAt
    ) {
        static TrashItemDto from(DeletedItem d) {
            return new TrashItemDto(d.getId(), d.getEntityType(), d.getOriginalId(),
                    d.getTitle(), d.getSummary() == null ? "" : d.getSummary(), d.getDeletedAt(), d.getExpiresAt());
        }
    }

    @Transactional
    public void snapshot(UUID userId, String entityType, UUID originalId, String title, String summary, Object payload) {
        try {
            DeletedItem d = new DeletedItem();
            d.setUserId(userId);
            d.setEntityType(entityType);
            d.setOriginalId(originalId);
            d.setTitle(title == null || title.isBlank() ? entityType : (title.length() > 195 ? title.substring(0, 195) : title));
            d.setSummary(summary == null ? "" : (summary.length() > 495 ? summary.substring(0, 495) : summary));
            d.setPayloadJson(objectMapper.writeValueAsString(payload));
            trashRepo.save(d);
        } catch (Exception e) {
            // Never block deletion on serialization edge case, fail loudly only on critical mismatch
            throw new IllegalStateException("Could not archive deleted item into Recently Deleted.", e);
        }
    }

    @Transactional(readOnly = true)
    public List<TrashItemDto> list(UUID userId) {
        return trashRepo.findByUserIdOrderByDeletedAtDesc(userId).stream()
                .map(TrashItemDto::from).toList();
    }

    @Transactional
    public void restore(UUID userId, UUID trashId) {
        DeletedItem d = trashRepo.findByIdAndUserId(trashId, userId)
                .orElseThrow(() -> ApiException.notFound("Deleted item not found."));
        try {
            JsonNode n = objectMapper.readTree(d.getPayloadJson());
            switch (d.getEntityType()) {
                case "TASK" -> restoreTask(userId, n);
                case "JOURNAL" -> restoreJournal(userId, n);
                case "CALENDAR_EVENT" -> restoreEvent(userId, n);
                case "GOAL" -> restoreGoal(userId, n);
                case "HABIT" -> restoreHabit(userId, n);
                case "WATER_LOG" -> restoreWater(userId, n);
                case "FITNESS_LOG" -> restoreFitness(userId, n);
                case "SLEEP_LOG" -> restoreSleep(userId, n);
                case "WEIGHT_LOG" -> restoreWeight(userId, n);
                case "MEAL_LOG" -> restoreMeal(userId, n);
                case "MOOD_LOG" -> restoreMood(userId, n);
                case "TRANSACTION" -> restoreTx(userId, n);
                case "SAVINGS_DEPOSIT" -> restoreDeposit(userId, n);
                case "CUSTOM_QUOTE" -> restoreQuote(userId, n);
                case "JAVA_TOPIC" -> restoreTopic(userId, n);
                case "CODING_PROBLEM" -> restoreProblem(userId, n);
                case "MEMORY" -> restoreMemory(userId, n);
                default -> throw ApiException.badRequest("Restore is not supported for type: " + d.getEntityType());
            }
            trashRepo.delete(d);
        } catch (ApiException ae) {
            throw ae;
        } catch (Exception e) {
            throw ApiException.badRequest("Could not restore this item: " + e.getMessage());
        }
    }

    @Transactional
    public void permanentDelete(UUID userId, UUID trashId) {
        DeletedItem d = trashRepo.findByIdAndUserId(trashId, userId)
                .orElseThrow(() -> ApiException.notFound("Deleted item not found."));
        purgeFilesIfMemory(d);
        trashRepo.delete(d);
    }

    @Transactional
    public void emptyTrash(UUID userId) {
        List<DeletedItem> all = trashRepo.findByUserIdOrderByDeletedAtDesc(userId);
        for (DeletedItem d : all) purgeFilesIfMemory(d);
        trashRepo.deleteAll(all);
    }

    private void purgeFilesIfMemory(DeletedItem d) {
        if (!"MEMORY".equals(d.getEntityType())) return;
        try {
            JsonNode n = objectMapper.readTree(d.getPayloadJson());
            if (n.has("photos") && n.get("photos").isArray()) {
                for (JsonNode p : n.get("photos")) {
                    photoStorageService.deleteFromTrash(txt(p, "storageProvider", "LOCAL"), txt(p, "storageKey", ""));
                }
            }
        } catch (Exception ignored) {}
    }

    // --- Restore helpers ---
    private void restoreTask(UUID uid, JsonNode n) {
        Task t = new Task();
        t.setUserId(uid);
        t.setTitle(txt(n, "title", "Restored Task"));
        t.setDescription(txt(n, "description", ""));
        t.setTaskDate(LocalDate.parse(txt(n, "taskDate", LocalDate.now().toString())));
        t.setPriority(txt(n, "priority", "MEDIUM"));
        t.setStatus(txt(n, "status", "PENDING"));
        t.setStartTime(blankNull(n, "startTime"));
        t.setDeadlineTime(blankNull(n, "deadlineTime"));
        t.setSortOrder(n.path("sortOrder").asInt(0));
        taskRepo.save(t);
    }

    private void restoreJournal(UUID uid, JsonNode n) {
        JournalEntry j = new JournalEntry();
        j.setUserId(uid);
        j.setEntryDate(LocalDate.parse(txt(n, "entryDate", LocalDate.now().toString())));
        j.setTitle(txt(n, "title", "Restored Journal"));
        j.setContent(txt(n, "content", ""));
        j.setMood(blankNull(n, "mood"));
        j.setTagsCsv(txt(n, "tagsCsv", ""));
        journalRepo.save(j);
    }

    private void restoreEvent(UUID uid, JsonNode n) {
        CalendarEvent e = new CalendarEvent();
        e.setUserId(uid);
        e.setTitle(txt(n, "title", "Restored Event"));
        e.setDescription(txt(n, "description", ""));
        e.setEventDate(LocalDate.parse(txt(n, "eventDate", LocalDate.now().toString())));
        e.setStartTime(blankNull(n, "startTime"));
        e.setEndTime(blankNull(n, "endTime"));
        e.setEventType(txt(n, "eventType", "EVENT"));
        e.setColorHex(txt(n, "colorHex", "#3B82F6"));
        eventRepo.save(e);
    }

    private void restoreGoal(UUID uid, JsonNode n) {
        Goal g = new Goal();
        g.setUserId(uid);
        g.setTitle(txt(n, "title", "Restored Goal"));
        g.setDescription(txt(n, "description", ""));
        String td = blankNull(n, "targetDate");
        if (td != null) g.setTargetDate(LocalDate.parse(td));
        g.setStatus(txt(n, "status", "ACTIVE"));
        g.setProgressPct(n.path("progressPct").asInt(0));
        goalRepo.save(g);
    }

    private void restoreHabit(UUID uid, JsonNode n) {
        Habit h = new Habit();
        h.setUserId(uid);
        h.setTitle(txt(n, "title", "Restored Habit"));
        h.setDescription(txt(n, "description", ""));
        h.setFrequency(txt(n, "frequency", "DAILY"));
        h.setTargetPerPeriod(Math.max(1, n.path("targetPerPeriod").asInt(1)));
        h.setColorHex(txt(n, "colorHex", "#10B981"));
        habitRepo.save(h);
    }

    private void restoreWater(UUID uid, JsonNode n) {
        WaterLog w = new WaterLog();
        w.setUserId(uid);
        w.setLogDate(LocalDate.parse(txt(n, "logDate", LocalDate.now().toString())));
        w.setAmountMl(Math.max(1, n.path("amountMl").asInt(250)));
        w.setNotes(txt(n, "notes", ""));
        waterRepo.save(w);
    }

    private void restoreFitness(UUID uid, JsonNode n) {
        FitnessLog f = new FitnessLog();
        f.setUserId(uid);
        f.setLogDate(LocalDate.parse(txt(n, "logDate", LocalDate.now().toString())));
        f.setSteps(n.path("steps").asInt(0));
        f.setWalkingMinutes(n.path("walkingMinutes").asInt(0));
        f.setExerciseType(txt(n, "exerciseType", "Walking"));
        f.setDurationMinutes(n.path("durationMinutes").asInt(0));
        f.setNotes(txt(n, "notes", ""));
        fitnessRepo.save(f);
    }

    private void restoreSleep(UUID uid, JsonNode n) {
        SleepLog s = new SleepLog();
        s.setUserId(uid);
        s.setSleepDate(LocalDate.parse(txt(n, "sleepDate", LocalDate.now().toString())));
        String bed = txt(n, "bedtime", "22:30");
        String wake = txt(n, "wakeTime", "06:15");
        s.setBedtime(bed);
        s.setWakeTime(wake);
        s.setDurationHours(HealthService.calculateSleepHours(bed, wake));
        s.setQuality(txt(n, "quality", "GOOD"));
        s.setNotes(txt(n, "notes", ""));
        sleepRepo.save(s);
    }

    private void restoreWeight(UUID uid, JsonNode n) {
        WeightLog w = new WeightLog();
        w.setUserId(uid);
        w.setLogDate(LocalDate.parse(txt(n, "logDate", LocalDate.now().toString())));
        w.setWeightKg(new BigDecimal(txt(n, "weightKg", "65")));
        w.setNotes(txt(n, "notes", ""));
        weightRepo.save(w);
    }

    private void restoreMeal(UUID uid, JsonNode n) {
        MealLog m = new MealLog();
        m.setUserId(uid);
        m.setLogDate(LocalDate.parse(txt(n, "logDate", LocalDate.now().toString())));
        m.setMealType(txt(n, "mealType", "BREAKFAST"));
        m.setDescription(txt(n, "description", ""));
        if (n.hasNonNull("calories")) m.setCalories(n.get("calories").asInt());
        m.setNotes(txt(n, "notes", ""));
        mealRepo.save(m);
    }

    private void restoreMood(UUID uid, JsonNode n) {
        MoodLog m = new MoodLog();
        m.setUserId(uid);
        m.setLogDate(LocalDate.parse(txt(n, "logDate", LocalDate.now().toString())));
        m.setMood(txt(n, "mood", "GOOD"));
        m.setNotes(txt(n, "notes", ""));
        moodRepo.save(m);
    }

    private void restoreTx(UUID uid, JsonNode n) {
        FinanceTransaction t = new FinanceTransaction();
        t.setUserId(uid);
        String cid = blankNull(n, "categoryId");
        if (cid != null) { try { t.setCategoryId(UUID.fromString(cid)); } catch (Exception ignored) {} }
        t.setTxType(txt(n, "txType", "EXPENSE"));
        t.setAmount(new BigDecimal(txt(n, "amount", "0")));
        t.setTxDate(LocalDate.parse(txt(n, "txDate", LocalDate.now().toString())));
        t.setDescription(txt(n, "description", ""));
        t.setPaymentMethod(txt(n, "paymentMethod", ""));
        t.setNotes(txt(n, "notes", ""));
        txRepo.save(t);
    }

    private void restoreDeposit(UUID uid, JsonNode n) {
        SavingsDeposit d = new SavingsDeposit();
        d.setUserId(uid);
        LocalDate dt = LocalDate.parse(txt(n, "depositDate", LocalDate.now().toString()));
        d.setAmount(new BigDecimal(txt(n, "amount", "0")));
        d.setDepositDate(dt);
        d.setDepositYear(n.path("depositYear").asInt(dt.getYear()));
        d.setDepositMonth(n.path("depositMonth").asInt(dt.getMonthValue()));
        d.setNotes(txt(n, "notes", ""));
        depositRepo.save(d);
    }

    private void restoreQuote(UUID uid, JsonNode n) {
        MotivationalQuote q = new MotivationalQuote();
        q.setUserId(uid);
        q.setCustom(true);
        q.setText(txt(n, "text", ""));
        q.setAuthor(txt(n, "author", "Me"));
        q.setCategory(txt(n, "category", "Consistency"));
        quoteRepo.save(q);
    }

    private void restoreTopic(UUID uid, JsonNode n) {
        LearningTopic t = new LearningTopic();
        t.setUserId(uid);
        t.setSubject("JAVA");
        t.setTitle(txt(n, "title", "Restored Topic"));
        t.setTrack(txt(n, "track", "Core Java"));
        t.setDifficulty(txt(n, "difficulty", "BEGINNER"));
        t.setStatus(txt(n, "status", "NOT_STARTED"));
        t.setExplanation(txt(n, "explanation", ""));
        t.setKeyConcepts(txt(n, "keyConcepts", ""));
        t.setSyntax(txt(n, "syntax", ""));
        t.setCodeExamples(txt(n, "codeExamples", ""));
        t.setNotes(txt(n, "notes", ""));
        t.setResources(txt(n, "resources", ""));
        t.setSortOrder(n.path("sortOrder").asInt(99));
        t.setDefault(false);
        topicRepo.save(t);
    }

    private void restoreProblem(UUID uid, JsonNode n) {
        CodingProblem p = new CodingProblem();
        p.setUserId(uid);
        p.setTitle(txt(n, "title", "Restored Problem"));
        p.setPlatform(txt(n, "platform", "LEETCODE"));
        p.setCustomPlatform(blankNull(n, "customPlatform"));
        p.setTopic(txt(n, "topic", "Arrays"));
        p.setDifficulty(txt(n, "difficulty", "EASY"));
        p.setProblemUrl(txt(n, "problemUrl", ""));
        p.setSolutionUrl(txt(n, "solutionUrl", ""));
        p.setAttemptDate(LocalDate.parse(txt(n, "attemptDate", LocalDate.now().toString())));
        p.setSolved(n.path("solved").asBoolean(false));
        String sd = blankNull(n, "solvedDate");
        if (sd != null) p.setSolvedDate(LocalDate.parse(sd));
        p.setNotes(txt(n, "notes", ""));
        codingRepo.save(p);
    }

    private void restoreMemory(UUID uid, JsonNode n) {
        Memory m = new Memory();
        m.setUserId(uid);
        m.setTitle(txt(n, "title", "Restored Memory"));
        m.setEventDate(LocalDate.parse(txt(n, "eventDate", LocalDate.now().toString())));
        m.setDescription(txt(n, "description", ""));
        m.setPeopleInvolved(txt(n, "peopleInvolved", ""));
        m.setLocationText(txt(n, "locationText", ""));
        m.setCategory(txt(n, "category", "Personal"));
        m.setMood(blankNull(n, "mood"));
        m.setPersonalNotes(txt(n, "personalNotes", ""));
        m.setFavorite(n.path("favorite").asBoolean(false));
        Memory saved = memoryRepo.save(m);

        if (n.has("photos") && n.get("photos").isArray()) {
            for (JsonNode p : n.get("photos")) {
                String provider = txt(p, "storageProvider", "LOCAL");
                String key = txt(p, "storageKey", "");
                photoStorageService.restoreFromTrash(provider, key);
                UUID photoId = UUID.randomUUID();
                MemoryPhoto mp = new MemoryPhoto();
                mp.setId(photoId);
                mp.setUserId(uid);
                mp.setMemoryId(saved.getId());
                mp.setStorageProvider(provider);
                mp.setStorageKey(key);
                mp.setPhotoUrl("/api/memories/photos/" + photoId + "/content");
                mp.setCaption(txt(p, "caption", ""));
                mp.setOriginalFilename(txt(p, "originalFilename", "restored.png"));
                mp.setContentType(txt(p, "contentType", "image/png"));
                mp.setFileSizeBytes(p.path("fileSizeBytes").asLong(0));
                mp.setDisplayOrder(p.path("displayOrder").asInt(0));
                memoryPhotoRepo.save(mp);
            }
        }
    }

    private String txt(JsonNode n, String field, String def) {
        return (n.hasNonNull(field) && !n.get(field).isNull()) ? n.get(field).asText() : def;
    }
    private String blankNull(JsonNode n, String field) {
        if (!n.hasNonNull(field)) return null;
        String v = n.get(field).asText();
        return (v == null || v.isBlank()) ? null : v;
    }
}
