package com.mode365.personal;

import com.mode365.common.ApiException;
import com.mode365.memories.Memory;
import com.mode365.memories.MemoryPhotoRepository;
import com.mode365.memories.MemoryRepository;
import com.mode365.task.Task;
import com.mode365.task.TaskRepository;
import com.mode365.trash.TrashService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class PersonalService {
    private final CalendarEventRepository eventRepo;
    private final GoalRepository goalRepo;
    private final GoalMilestoneRepository milestoneRepo;
    private final HabitRepository habitRepo;
    private final HabitLogRepository habitLogRepo;
    private final JournalEntryRepository journalRepo;
    private final TaskRepository taskRepo;
    private final MemoryRepository memoryRepo;
    private final MemoryPhotoRepository memoryPhotoRepo;
    private final TrashService trashService;

    public PersonalService(
            CalendarEventRepository eventRepo,
            GoalRepository goalRepo,
            GoalMilestoneRepository milestoneRepo,
            HabitRepository habitRepo,
            HabitLogRepository habitLogRepo,
            JournalEntryRepository journalRepo,
            TaskRepository taskRepo,
            MemoryRepository memoryRepo,
            MemoryPhotoRepository memoryPhotoRepo,
            TrashService trashService
    ) {
        this.eventRepo = eventRepo;
        this.goalRepo = goalRepo;
        this.milestoneRepo = milestoneRepo;
        this.habitRepo = habitRepo;
        this.habitLogRepo = habitLogRepo;
        this.journalRepo = journalRepo;
        this.taskRepo = taskRepo;
        this.memoryRepo = memoryRepo;
        this.memoryPhotoRepo = memoryPhotoRepo;
        this.trashService = trashService;
    }

    // --- CALENDAR ---
    @Transactional(readOnly = true)
    public List<PersonalDtos.CalendarItemDto> getCalendarRange(UUID userId, LocalDate start, LocalDate end) {
        List<PersonalDtos.CalendarItemDto> items = new ArrayList<>();
        for (CalendarEvent e : eventRepo.findByUserIdAndEventDateBetweenOrderByEventDateAscStartTimeAsc(userId, start, end)) {
            items.add(new PersonalDtos.CalendarItemDto(e.getId(), "CUSTOM", e.getTitle(), nz(e.getDescription()),
                    e.getEventDate(), e.getStartTime(), e.getEndTime(), e.getEventType(), e.getColorHex(), true));
        }
        for (Task t : taskRepo.findByUserIdAndTaskDateBetweenOrderByTaskDateDescSortOrderAscCreatedAtAsc(userId, start, end)) {
            String col = "COMPLETED".equals(t.getStatus()) ? "#10B981" : ("NOT_COMPLETED".equals(t.getStatus()) ? "#EF4444" : "#F59E0B");
            items.add(new PersonalDtos.CalendarItemDto(t.getId(), "TASK", t.getTitle(), nz(t.getDescription()),
                    t.getTaskDate(), t.getStartTime(), t.getDeadlineTime(), "TASK", col, false));
        }
        for (Goal g : goalRepo.findByUserIdOrderByStatusAscTargetDateAscCreatedAtDesc(userId)) {
            if (g.getTargetDate() != null && !g.getTargetDate().isBefore(start) && !g.getTargetDate().isAfter(end)) {
                items.add(new PersonalDtos.CalendarItemDto(g.getId(), "GOAL", g.getTitle(), nz(g.getDescription()),
                        g.getTargetDate(), null, null, "GOAL", "#8B5CF6", false));
            }
        }
        Map<UUID, Long> photoCounts = memoryPhotoRepo.findByUserIdOrderByDisplayOrderAscUploadedAtAsc(userId).stream()
                .collect(java.util.stream.Collectors.groupingBy(com.mode365.memories.MemoryPhoto::getMemoryId, java.util.stream.Collectors.counting()));
        for (Memory mem : memoryRepo.findByUserIdAndEventDateBetweenOrderByEventDateDescCreatedAtDesc(userId, start, end)) {
            long pc = photoCounts.getOrDefault(mem.getId(), 0L);
            String desc = nz(mem.getDescription());
            if (desc.length() > 140) desc = desc.substring(0, 140) + "...";
            String suffix = pc > 0 ? " (" + pc + (pc == 1 ? " photo" : " photos") + ")" : "";
            items.add(new PersonalDtos.CalendarItemDto(mem.getId(), "MEMORY", mem.getTitle(), desc + suffix,
                    mem.getEventDate(), null, null, mem.getCategory(), "#EC4899", false));
        }
        items.sort(Comparator.comparing(PersonalDtos.CalendarItemDto::date)
                .thenComparing(i -> i.startTime() == null ? "99:99" : i.startTime()));
        return items;
    }

    @Transactional
    public PersonalDtos.CalendarItemDto createEvent(UUID userId, PersonalDtos.EventRequest req) {
        CalendarEvent e = new CalendarEvent();
        e.setUserId(userId);
        applyEvent(e, req);
        CalendarEvent s = eventRepo.save(e);
        return new PersonalDtos.CalendarItemDto(s.getId(), "CUSTOM", s.getTitle(), nz(s.getDescription()),
                s.getEventDate(), s.getStartTime(), s.getEndTime(), s.getEventType(), s.getColorHex(), true);
    }

    @Transactional
    public PersonalDtos.CalendarItemDto updateEvent(UUID userId, UUID id, PersonalDtos.EventRequest req) {
        CalendarEvent e = eventRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Event not found."));
        applyEvent(e, req);
        CalendarEvent s = eventRepo.save(e);
        return new PersonalDtos.CalendarItemDto(s.getId(), "CUSTOM", s.getTitle(), nz(s.getDescription()),
                s.getEventDate(), s.getStartTime(), s.getEndTime(), s.getEventType(), s.getColorHex(), true);
    }

    @Transactional
    public void deleteEvent(UUID userId, UUID id) {
        CalendarEvent e = eventRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Event not found."));
        trashService.snapshot(userId, "CALENDAR_EVENT", e.getId(), e.getTitle(), e.getEventDate() + " · " + e.getEventType(), e);
        eventRepo.delete(e);
    }

    private void applyEvent(CalendarEvent e, PersonalDtos.EventRequest req) {
        e.setTitle(req.title().trim());
        e.setDescription(nz(req.description()));
        e.setEventDate(req.eventDate());
        e.setStartTime(blankToNull(req.startTime()));
        e.setEndTime(blankToNull(req.endTime()));
        e.setEventType(req.eventType());
        e.setColorHex(req.colorHex() == null || req.colorHex().isBlank() ? "#3B82F6" : req.colorHex().toUpperCase());
    }

    // --- GOALS ---
    @Transactional(readOnly = true)
    public List<PersonalDtos.GoalDto> listGoals(UUID userId) {
        return goalRepo.findByUserIdOrderByStatusAscTargetDateAscCreatedAtDesc(userId).stream()
                .map(g -> toGoalDto(g, userId)).toList();
    }

    @Transactional
    public PersonalDtos.GoalDto createGoal(UUID userId, PersonalDtos.GoalRequest req) {
        Goal g = new Goal();
        g.setUserId(userId);
        g.setTitle(req.title().trim());
        g.setDescription(nz(req.description()));
        g.setTargetDate(req.targetDate());
        g.setStatus(req.status() == null ? "ACTIVE" : req.status());
        g.setProgressPct(req.progressPct() == null ? 0 : req.progressPct());
        if ("COMPLETED".equals(g.getStatus())) g.setCompletedAt(Instant.now());
        return toGoalDto(goalRepo.save(g), userId);
    }

    @Transactional
    public PersonalDtos.GoalDto updateGoal(UUID userId, UUID id, PersonalDtos.GoalRequest req) {
        Goal g = goalRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Goal not found."));
        g.setTitle(req.title().trim());
        g.setDescription(nz(req.description()));
        g.setTargetDate(req.targetDate());
        if (req.status() != null) {
            g.setStatus(req.status());
            g.setCompletedAt("COMPLETED".equals(req.status()) ? Instant.now() : null);
        }
        if (req.progressPct() != null) g.setProgressPct(req.progressPct());
        return toGoalDto(goalRepo.save(g), userId);
    }

    @Transactional
    public void deleteGoal(UUID userId, UUID id) {
        Goal g = goalRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Goal not found."));
        trashService.snapshot(userId, "GOAL", g.getId(), g.getTitle(), g.getStatus() + " · " + g.getProgressPct() + "%", g);
        goalRepo.delete(g);
    }

    @Transactional
    public PersonalDtos.MilestoneDto addMilestone(UUID userId, UUID goalId, PersonalDtos.MilestoneRequest req) {
        Goal g = goalRepo.findByIdAndUserId(goalId, userId).orElseThrow(() -> ApiException.notFound("Goal not found."));
        int order = milestoneRepo.findByGoalIdAndUserIdOrderBySortOrderAscCreatedAtAsc(goalId, userId).size();
        GoalMilestone m = new GoalMilestone();
        m.setUserId(userId); m.setGoalId(goalId); m.setTitle(req.title().trim());
        m.setTargetDate(req.targetDate()); m.setCompleted(false); m.setSortOrder(order);
        GoalMilestone saved = milestoneRepo.save(m);
        recalcGoalProgress(g, userId);
        return PersonalDtos.MilestoneDto.from(saved);
    }

    @Transactional
    public PersonalDtos.MilestoneDto toggleMilestone(UUID userId, UUID milestoneId, boolean completed) {
        GoalMilestone m = milestoneRepo.findByIdAndUserId(milestoneId, userId)
                .orElseThrow(() -> ApiException.notFound("Milestone not found."));
        m.setCompleted(completed);
        m.setCompletedAt(completed ? Instant.now() : null);
        GoalMilestone saved = milestoneRepo.save(m);
        goalRepo.findByIdAndUserId(m.getGoalId(), userId).ifPresent(g -> recalcGoalProgress(g, userId));
        return PersonalDtos.MilestoneDto.from(saved);
    }

    @Transactional
    public PersonalDtos.MilestoneDto updateMilestone(UUID userId, UUID milestoneId, PersonalDtos.MilestoneRequest req) {
        GoalMilestone m = milestoneRepo.findByIdAndUserId(milestoneId, userId)
                .orElseThrow(() -> ApiException.notFound("Milestone not found."));
        m.setTitle(req.title().trim());
        m.setTargetDate(req.targetDate());
        return PersonalDtos.MilestoneDto.from(milestoneRepo.save(m));
    }

    @Transactional
    public void deleteMilestone(UUID userId, UUID milestoneId) {
        GoalMilestone m = milestoneRepo.findByIdAndUserId(milestoneId, userId)
                .orElseThrow(() -> ApiException.notFound("Milestone not found."));
        UUID gid = m.getGoalId();
        milestoneRepo.delete(m);
        goalRepo.findByIdAndUserId(gid, userId).ifPresent(g -> recalcGoalProgress(g, userId));
    }

    private void recalcGoalProgress(Goal g, UUID userId) {
        List<GoalMilestone> ms = milestoneRepo.findByGoalIdAndUserIdOrderBySortOrderAscCreatedAtAsc(g.getId(), userId);
        if (!ms.isEmpty()) {
            long done = ms.stream().filter(GoalMilestone::isCompleted).count();
            g.setProgressPct((int) Math.round((done * 100.0) / ms.size()));
            goalRepo.save(g);
        }
    }

    private PersonalDtos.GoalDto toGoalDto(Goal g, UUID userId) {
        List<PersonalDtos.MilestoneDto> ms = milestoneRepo
                .findByGoalIdAndUserIdOrderBySortOrderAscCreatedAtAsc(g.getId(), userId)
                .stream().map(PersonalDtos.MilestoneDto::from).toList();
        return new PersonalDtos.GoalDto(g.getId(), g.getTitle(), nz(g.getDescription()),
                g.getTargetDate(), g.getStatus(), g.getProgressPct(), g.getCompletedAt(), ms);
    }

    // --- HABITS ---
    @Transactional(readOnly = true)
    public List<PersonalDtos.HabitDto> listHabits(UUID userId, LocalDate today) {
        LocalDate start = today.minusDays(13);
        return habitRepo.findByUserIdOrderByCreatedAtAsc(userId).stream().map(h -> {
            List<LocalDate> doneDates = habitLogRepo
                    .findByHabitIdAndUserIdAndLogDateBetweenOrderByLogDateAsc(h.getId(), userId, start, today)
                    .stream().filter(HabitLog::isCompleted).map(HabitLog::getLogDate).toList();
            return new PersonalDtos.HabitDto(h.getId(), h.getTitle(), nz(h.getDescription()),
                    h.getFrequency(), h.getTargetPerPeriod(), h.isActive(), h.getColorHex(),
                    doneDates, doneDates.size());
        }).toList();
    }

    @Transactional
    public PersonalDtos.HabitDto createHabit(UUID userId, PersonalDtos.HabitRequest req) {
        Habit h = new Habit();
        h.setUserId(userId); h.setTitle(req.title().trim()); h.setDescription(nz(req.description()));
        h.setFrequency(req.frequency()); h.setTargetPerPeriod(req.targetPerPeriod());
        h.setColorHex(req.colorHex() == null || req.colorHex().isBlank() ? "#10B981" : req.colorHex().toUpperCase());
        Habit s = habitRepo.save(h);
        return new PersonalDtos.HabitDto(s.getId(), s.getTitle(), nz(s.getDescription()), s.getFrequency(),
                s.getTargetPerPeriod(), s.isActive(), s.getColorHex(), List.of(), 0);
    }

    @Transactional
    public PersonalDtos.HabitDto updateHabit(UUID userId, UUID id, PersonalDtos.HabitRequest req) {
        Habit h = habitRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Habit not found."));
        h.setTitle(req.title().trim());
        h.setDescription(nz(req.description()));
        h.setFrequency(req.frequency());
        h.setTargetPerPeriod(req.targetPerPeriod());
        if (req.colorHex() != null && !req.colorHex().isBlank()) h.setColorHex(req.colorHex().toUpperCase());
        Habit s = habitRepo.save(h);
        return listHabits(userId, LocalDate.now()).stream().filter(x -> x.id().equals(s.getId())).findFirst()
                .orElse(new PersonalDtos.HabitDto(s.getId(), s.getTitle(), nz(s.getDescription()), s.getFrequency(),
                        s.getTargetPerPeriod(), s.isActive(), s.getColorHex(), List.of(), 0));
    }

    @Transactional
    public void deleteHabit(UUID userId, UUID id) {
        Habit h = habitRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Habit not found."));
        trashService.snapshot(userId, "HABIT", h.getId(), h.getTitle(), h.getFrequency(), h);
        habitRepo.delete(h);
    }

    @Transactional
    public void toggleHabitLog(UUID userId, UUID habitId, PersonalDtos.HabitToggleRequest req) {
        habitRepo.findByIdAndUserId(habitId, userId).orElseThrow(() -> ApiException.notFound("Habit not found."));
        HabitLog hl = habitLogRepo.findByHabitIdAndUserIdAndLogDate(habitId, userId, req.logDate())
                .orElseGet(() -> {
                    HabitLog n = new HabitLog();
                    n.setUserId(userId); n.setHabitId(habitId); n.setLogDate(req.logDate());
                    return n;
                });
        hl.setCompleted(req.completed());
        hl.setNotes(nz(req.notes()));
        habitLogRepo.save(hl);
    }

    // --- JOURNAL ---
    @Transactional(readOnly = true)
    public List<PersonalDtos.JournalDto> listJournal(UUID userId, String q) {
        return journalRepo.findByUserIdOrderByEntryDateDescCreatedAtDesc(userId).stream()
                .filter(j -> {
                    if (q == null || q.isBlank()) return true;
                    String s = q.trim().toLowerCase();
                    return j.getTitle().toLowerCase().contains(s)
                            || j.getContent().toLowerCase().contains(s)
                            || nz(j.getTagsCsv()).toLowerCase().contains(s);
                })
                .map(PersonalDtos.JournalDto::from).toList();
    }

    @Transactional
    public PersonalDtos.JournalDto createJournal(UUID userId, PersonalDtos.JournalRequest req) {
        JournalEntry j = new JournalEntry();
        j.setUserId(userId);
        applyJournal(j, req);
        return PersonalDtos.JournalDto.from(journalRepo.save(j));
    }

    @Transactional
    public PersonalDtos.JournalDto updateJournal(UUID userId, UUID id, PersonalDtos.JournalRequest req) {
        JournalEntry j = journalRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Journal entry not found."));
        applyJournal(j, req);
        return PersonalDtos.JournalDto.from(journalRepo.save(j));
    }

    @Transactional
    public void deleteJournal(UUID userId, UUID id) {
        JournalEntry j = journalRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Journal entry not found."));
        trashService.snapshot(userId, "JOURNAL", j.getId(), j.getTitle(), j.getEntryDate().toString(), j);
        journalRepo.delete(j);
    }

    private void applyJournal(JournalEntry j, PersonalDtos.JournalRequest req) {
        j.setEntryDate(req.entryDate());
        j.setTitle(req.title().trim());
        j.setContent(req.content().trim());
        j.setMood(blankToNull(req.mood()));
        j.setTagsCsv(nz(req.tagsCsv()));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> exportAll(UUID userId) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("calendarEvents", eventRepo.findByUserIdOrderByEventDateDesc(userId));
        m.put("goals", listGoals(userId));
        m.put("habits", listHabits(userId, LocalDate.now()));
        m.put("journalEntries", listJournal(userId, null));
        return m;
    }

    private String nz(String s) { return s == null ? "" : s.trim(); }
    private String blankToNull(String s) { return (s == null || s.isBlank()) ? null : s.trim(); }
}
