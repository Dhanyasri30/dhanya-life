package com.mode365.routine;

import com.mode365.common.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class RoutineService {
    private final RoutineTemplateRepository templateRepo;
    private final RoutineActivityRepository activityRepo;

    public RoutineService(RoutineTemplateRepository templateRepo, RoutineActivityRepository activityRepo) {
        this.templateRepo = templateRepo;
        this.activityRepo = activityRepo;
    }

    private record SeedAct(String title, String timeLabel, String start, String end, String desc) {}

    private static final List<SeedAct> COLLEGE_DAY = List.of(
            new SeedAct("Wake up", "6:15 AM", "06:15", null, "Start the day on time"),
            new SeedAct("Drink water and morning reset", "6:15–6:25 AM", "06:15", "06:25", "Hydrate and refresh"),
            new SeedAct("Quiet time / stretching", "6:25–6:35 AM", "06:25", "06:35", "Mobility and calm focus"),
            new SeedAct("Bath, grooming, breakfast and getting ready", "6:35–7:20 AM", "06:35", "07:20", "Morning preparation"),
            new SeedAct("Prepare for departure", "7:20–7:30 AM", "07:20", "07:30", "Bag, bottle, ID, essentials"),
            new SeedAct("Leave for college by bus", "7:30 AM", "07:30", null, "Morning commute"),
            new SeedAct("College and travel", "Daytime", "08:00", "18:45", "Classes, labs, and commute"),
            new SeedAct("Reach home", "6:45 PM", "18:45", null, "Return from college"),
            new SeedAct("Rest and refresh", "6:45–7:30 PM", "18:45", "19:30", "Unwind and snack"),
            new SeedAct("Java learning", "7:30–8:20 PM", "19:30", "20:20", "Focused Java roadmap session"),
            new SeedAct("Short break", "8:20–8:30 PM", "20:20", "20:30", "Rest eyes and stretch"),
            new SeedAct("Coding practice", "8:30–9:10 PM", "20:30", "21:10", "Solve 2 coding problems"),
            new SeedAct("Assignments and personal tasks", "9:10–9:40 PM", "21:10", "21:40", "Wrap up planned manual tasks"),
            new SeedAct("Daily review", "9:40–10:00 PM", "21:40", "22:00", "Update task statuses and plan tomorrow"),
            new SeedAct("Wind down", "10:00–10:30 PM", "22:00", "22:30", "Screen-free calm routine"),
            new SeedAct("Sleep", "10:30 PM", "22:30", null, "Rest for 7h 45m recovery")
    );

    private static final List<SeedAct> SUNDAY = List.of(
            new SeedAct("Wake up", "7:30 AM", "07:30", null, "Relaxed Sunday start"),
            new SeedAct("Hydrate & light stretching", "7:30–8:00 AM", "07:30", "08:00", "Morning movement"),
            new SeedAct("Breakfast & family time", "8:00–9:30 AM", "08:00", "09:30", "Unrushed morning"),
            new SeedAct("Java revision & mini project", "10:00–12:00 PM", "10:00", "12:00", "Consolidate the week's topics"),
            new SeedAct("Weekly review & finance check", "5:00–5:45 PM", "17:00", "17:45", "Review tasks, habits, and savings"),
            new SeedAct("Plan the week ahead", "8:30–9:00 PM", "20:30", "21:00", "Prepare Monday priorities"),
            new SeedAct("Wind down & sleep", "10:30 PM", "22:30", null, "Reset for college week")
    );

    private static final List<SeedAct> HOLIDAY = List.of(
            new SeedAct("Wake up", "7:00 AM", "07:00", null, "Refreshed holiday start"),
            new SeedAct("Morning water & workout", "7:15–8:00 AM", "07:15", "08:00", "Extended wellness session"),
            new SeedAct("Deep Java & coding block", "10:00–12:30 PM", "10:00", "12:30", "Deep uninterrupted study"),
            new SeedAct("Personal projects / rest", "3:00–6:00 PM", "15:00", "18:00", "Flexible afternoon"),
            new SeedAct("Daily review", "9:30–10:00 PM", "21:30", "22:00", "Reflect and track progress"),
            new SeedAct("Sleep", "10:30 PM", "22:30", null, "Keep sleep schedule steady")
    );

    @Transactional
    public void ensureDefaultTemplates(UUID userId) {
        if (templateRepo.countByUserId(userId) > 0) return;

        createSeedTemplate(userId, "College Day", "COLLEGE_DAY", "Your default weekday college routine (6:15 AM – 10:30 PM).", true, true, 0, COLLEGE_DAY);
        createSeedTemplate(userId, "Sunday", "SUNDAY", "Balanced Sunday revision, rest, and weekly planning.", false, false, 1, SUNDAY);
        createSeedTemplate(userId, "Holiday", "HOLIDAY", "Flexible holiday schedule with deep learning and rest.", false, false, 2, HOLIDAY);
    }

    private void createSeedTemplate(UUID userId, String name, String type, String desc, boolean active, boolean isDefault, int order, List<SeedAct> acts) {
        RoutineTemplate t = new RoutineTemplate();
        t.setUserId(userId);
        t.setName(name);
        t.setTemplateType(type);
        t.setDescription(desc);
        t.setActive(active);
        t.setDefault(isDefault);
        t.setSortOrder(order);
        RoutineTemplate saved = templateRepo.save(t);

        for (int i = 0; i < acts.size(); i++) {
            SeedAct s = acts.get(i);
            RoutineActivity a = new RoutineActivity();
            a.setUserId(userId);
            a.setTemplateId(saved.getId());
            a.setTitle(s.title());
            a.setTimeLabel(s.timeLabel());
            a.setStartTime(s.start());
            a.setEndTime(s.end());
            a.setDescription(s.desc());
            a.setSortOrder(i);
            a.setEnabled(true);
            a.setReminderEnabled(false);
            activityRepo.save(a);
        }
    }

    @Transactional
    public List<RoutineDtos.TemplateDto> listTemplates(UUID userId) {
        ensureDefaultTemplates(userId);
        List<RoutineTemplate> templates = templateRepo.findByUserIdOrderBySortOrderAscCreatedAtAsc(userId);
        return templates.stream().map(t -> toDto(t, userId)).toList();
    }

    @Transactional
    public RoutineDtos.TemplateDto getActiveTemplate(UUID userId) {
        ensureDefaultTemplates(userId);
        RoutineTemplate active = templateRepo.findFirstByUserIdAndActiveTrueOrderBySortOrderAsc(userId)
                .orElseGet(() -> {
                    List<RoutineTemplate> all = templateRepo.findByUserIdOrderBySortOrderAscCreatedAtAsc(userId);
                    if (all.isEmpty()) throw ApiException.notFound("No routine templates found.");
                    RoutineTemplate first = all.get(0);
                    first.setActive(true);
                    return templateRepo.save(first);
                });
        return toDto(active, userId);
    }

    @Transactional
    public RoutineDtos.TemplateDto createTemplate(UUID userId, RoutineDtos.CreateTemplateRequest req) {
        ensureDefaultTemplates(userId);
        if (req.setActive()) {
            deactivateAll(userId);
        }
        RoutineTemplate t = new RoutineTemplate();
        t.setUserId(userId);
        t.setName(req.name().trim());
        t.setTemplateType(req.templateType());
        t.setDescription(req.description() == null ? "" : req.description().trim());
        t.setActive(req.setActive());
        t.setDefault(false);
        t.setSortOrder((int) templateRepo.countByUserId(userId));
        RoutineTemplate saved = templateRepo.save(t);
        return toDto(saved, userId);
    }

    @Transactional
    public RoutineDtos.TemplateDto updateTemplate(UUID userId, UUID templateId, RoutineDtos.UpdateTemplateRequest req) {
        RoutineTemplate t = templateRepo.findByIdAndUserId(templateId, userId)
                .orElseThrow(() -> ApiException.notFound("Routine template not found."));
        t.setName(req.name().trim());
        t.setTemplateType(req.templateType());
        t.setDescription(req.description() == null ? "" : req.description().trim());
        return toDto(templateRepo.save(t), userId);
    }

    @Transactional
    public RoutineDtos.TemplateDto activateTemplate(UUID userId, UUID templateId) {
        RoutineTemplate target = templateRepo.findByIdAndUserId(templateId, userId)
                .orElseThrow(() -> ApiException.notFound("Routine template not found."));
        deactivateAll(userId);
        target.setActive(true);
        return toDto(templateRepo.save(target), userId);
    }

    @Transactional
    public void deleteTemplate(UUID userId, UUID templateId) {
        RoutineTemplate t = templateRepo.findByIdAndUserId(templateId, userId)
                .orElseThrow(() -> ApiException.notFound("Routine template not found."));
        if (templateRepo.countByUserId(userId) <= 1) {
            throw ApiException.badRequest("You must keep at least one routine template.");
        }
        boolean wasActive = t.isActive();
        templateRepo.delete(t);
        if (wasActive) {
            templateRepo.findByUserIdOrderBySortOrderAscCreatedAtAsc(userId).stream().findFirst().ifPresent(first -> {
                first.setActive(true);
                templateRepo.save(first);
            });
        }
    }

    @Transactional
    public RoutineDtos.ActivityDto addActivity(UUID userId, UUID templateId, RoutineDtos.ActivityRequest req) {
        templateRepo.findByIdAndUserId(templateId, userId)
                .orElseThrow(() -> ApiException.notFound("Routine template not found."));
        int nextOrder = activityRepo.findByTemplateIdAndUserIdOrderBySortOrderAscCreatedAtAsc(templateId, userId).size();
        RoutineActivity a = new RoutineActivity();
        a.setUserId(userId);
        a.setTemplateId(templateId);
        a.setTitle(req.title().trim());
        a.setDescription(req.description() == null ? "" : req.description().trim());
        a.setTimeLabel(req.timeLabel().trim());
        a.setStartTime(blankToNull(req.startTime()));
        a.setEndTime(blankToNull(req.endTime()));
        a.setSortOrder(nextOrder);
        a.setEnabled(req.enabled() == null || req.enabled());
        a.setReminderEnabled(Boolean.TRUE.equals(req.reminderEnabled()));
        return RoutineDtos.ActivityDto.from(activityRepo.save(a));
    }

    @Transactional
    public RoutineDtos.ActivityDto updateActivity(UUID userId, UUID activityId, RoutineDtos.ActivityRequest req) {
        RoutineActivity a = activityRepo.findByIdAndUserId(activityId, userId)
                .orElseThrow(() -> ApiException.notFound("Routine activity not found."));
        a.setTitle(req.title().trim());
        a.setDescription(req.description() == null ? "" : req.description().trim());
        a.setTimeLabel(req.timeLabel().trim());
        a.setStartTime(blankToNull(req.startTime()));
        a.setEndTime(blankToNull(req.endTime()));
        if (req.enabled() != null) a.setEnabled(req.enabled());
        if (req.reminderEnabled() != null) a.setReminderEnabled(req.reminderEnabled());
        return RoutineDtos.ActivityDto.from(activityRepo.save(a));
    }

    @Transactional
    public void deleteActivity(UUID userId, UUID activityId) {
        RoutineActivity a = activityRepo.findByIdAndUserId(activityId, userId)
                .orElseThrow(() -> ApiException.notFound("Routine activity not found."));
        activityRepo.delete(a);
    }

    @Transactional
    public List<RoutineDtos.ActivityDto> reorderActivities(UUID userId, UUID templateId, List<UUID> orderedIds) {
        templateRepo.findByIdAndUserId(templateId, userId)
                .orElseThrow(() -> ApiException.notFound("Routine template not found."));
        List<RoutineActivity> acts = activityRepo.findByTemplateIdAndUserIdOrderBySortOrderAscCreatedAtAsc(templateId, userId);
        Map<UUID, RoutineActivity> map = new HashMap<>();
        acts.forEach(a -> map.put(a.getId(), a));
        int order = 0;
        List<RoutineActivity> updated = new ArrayList<>();
        if (orderedIds != null) {
            for (UUID id : orderedIds) {
                RoutineActivity a = map.remove(id);
                if (a != null) {
                    a.setSortOrder(order++);
                    updated.add(a);
                }
            }
        }
        for (RoutineActivity remaining : acts) {
            if (map.containsKey(remaining.getId())) {
                remaining.setSortOrder(order++);
                updated.add(remaining);
            }
        }
        return activityRepo.saveAll(updated).stream().map(RoutineDtos.ActivityDto::from).toList();
    }

    private void deactivateAll(UUID userId) {
        List<RoutineTemplate> all = templateRepo.findByUserIdOrderBySortOrderAscCreatedAtAsc(userId);
        for (RoutineTemplate t : all) {
            if (t.isActive()) {
                t.setActive(false);
                templateRepo.save(t);
            }
        }
    }

    private RoutineDtos.TemplateDto toDto(RoutineTemplate t, UUID userId) {
        List<RoutineDtos.ActivityDto> acts = activityRepo
                .findByTemplateIdAndUserIdOrderBySortOrderAscCreatedAtAsc(t.getId(), userId)
                .stream().map(RoutineDtos.ActivityDto::from).toList();
        return new RoutineDtos.TemplateDto(
                t.getId(), t.getName(), t.getTemplateType(),
                t.getDescription() == null ? "" : t.getDescription(),
                t.isActive(), t.isDefault(), t.getSortOrder(), acts
        );
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
