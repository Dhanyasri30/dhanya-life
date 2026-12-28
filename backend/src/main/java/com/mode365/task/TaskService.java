package com.mode365.task;

import com.mode365.common.ApiException;
import com.mode365.trash.TrashService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TaskService {
    private final TaskRepository taskRepo;
    private final TaskCategoryRepository categoryRepo;
    private final TaskLogRepository logRepo;
    private final DailyPlanRepository planRepo;
    private final TrashService trashService;

    public TaskService(
            TaskRepository taskRepo,
            TaskCategoryRepository categoryRepo,
            TaskLogRepository logRepo,
            DailyPlanRepository planRepo,
            TrashService trashService
    ) {
        this.taskRepo = taskRepo;
        this.categoryRepo = categoryRepo;
        this.logRepo = logRepo;
        this.planRepo = planRepo;
        this.trashService = trashService;
    }

    @Transactional
    public void ensureDefaultCategories(UUID userId) {
        if (categoryRepo.countByUserId(userId) > 0) return;
        String[][] defaults = {
                {"Personal", "#3B82F6"},
                {"College", "#8B5CF6"},
                {"Java & Coding", "#06B6D4"},
                {"Health", "#10B981"},
                {"Finance", "#F59E0B"},
                {"Assignments", "#F43F5E"}
        };
        for (int i = 0; i < defaults.length; i++) {
            TaskCategory c = new TaskCategory();
            c.setUserId(userId);
            c.setName(defaults[i][0]);
            c.setColorHex(defaults[i][1]);
            c.setSortOrder(i);
            c.setDefault(true);
            categoryRepo.save(c);
        }
    }

    @Transactional
    public List<TaskDtos.CategoryDto> listCategories(UUID userId) {
        ensureDefaultCategories(userId);
        return categoryRepo.findByUserIdOrderBySortOrderAscNameAsc(userId)
                .stream().map(TaskDtos.CategoryDto::from).toList();
    }

    @Transactional
    public TaskDtos.CategoryDto createCategory(UUID userId, TaskDtos.CreateCategoryRequest req) {
        ensureDefaultCategories(userId);
        String name = req.name().trim();
        if (categoryRepo.existsByUserIdAndNameIgnoreCase(userId, name)) {
            throw ApiException.conflict("Category '" + name + "' already exists.");
        }
        TaskCategory c = new TaskCategory();
        c.setUserId(userId);
        c.setName(name);
        c.setColorHex(req.colorHex() == null || req.colorHex().isBlank() ? "#3B82F6" : req.colorHex().toUpperCase());
        c.setSortOrder((int) categoryRepo.countByUserId(userId));
        c.setDefault(false);
        return TaskDtos.CategoryDto.from(categoryRepo.save(c));
    }

    @Transactional
    public void deleteCategory(UUID userId, UUID categoryId) {
        TaskCategory c = categoryRepo.findByIdAndUserId(categoryId, userId)
                .orElseThrow(() -> ApiException.notFound("Category not found."));
        categoryRepo.delete(c);
    }

    @Transactional
    public TaskDtos.DayBundleDto getDay(UUID userId, LocalDate date) {
        ensureDefaultCategories(userId);
        List<Task> tasks = taskRepo.findByUserIdAndTaskDateOrderBySortOrderAscCreatedAtAsc(userId, date);
        Map<UUID, TaskCategory> cats = categoryMap(userId);
        List<TaskDtos.TaskDto> dtos = tasks.stream().map(t -> toDto(t, cats)).toList();
        TaskDtos.TaskSummaryDto summary = TaskDtos.TaskSummaryDto.fromTasks(tasks);
        Optional<DailyPlan> optPlan = planRepo.findByUserIdAndPlanDate(userId, date);
        TaskDtos.DailyReviewDto review = new TaskDtos.DailyReviewDto(
                date,
                optPlan.map(p -> p.getReviewNote() == null ? "" : p.getReviewNote()).orElse(""),
                optPlan.map(DailyPlan::isReviewCompleted).orElse(false),
                optPlan.map(DailyPlan::getReviewedAt).orElse(null),
                summary,
                dtos
        );
        return new TaskDtos.DayBundleDto(date, summary, review, dtos);
    }

    @Transactional
    public TaskDtos.TaskDto createTask(UUID userId, TaskDtos.CreateTaskRequest req) {
        ensureDefaultCategories(userId);
        validateCategoryOwnership(userId, req.categoryId());
        int nextOrder = taskRepo.findByUserIdAndTaskDateOrderBySortOrderAscCreatedAtAsc(userId, req.taskDate()).size();

        Task t = new Task();
        t.setUserId(userId);
        t.setTitle(req.title().trim());
        t.setDescription(req.description() == null ? "" : req.description().trim());
        t.setTaskDate(req.taskDate());
        t.setPriority(req.priority());
        t.setStatus("PENDING"); // Always start PENDING — never auto-completed
        t.setCategoryId(req.categoryId());
        t.setStartTime(blankToNull(req.startTime()));
        t.setDeadlineTime(blankToNull(req.deadlineTime()));
        t.setSortOrder(nextOrder);
        Task saved = taskRepo.save(t);
        log(userId, saved.getId(), "CREATED", null, "PENDING", "Task planned for " + req.taskDate());
        return toDto(saved, categoryMap(userId));
    }

    @Transactional
    public TaskDtos.TaskDto updateTask(UUID userId, UUID taskId, TaskDtos.UpdateTaskRequest req) {
        Task t = getOwnedTask(userId, taskId);
        validateCategoryOwnership(userId, req.categoryId());
        t.setTitle(req.title().trim());
        t.setDescription(req.description() == null ? "" : req.description().trim());
        t.setTaskDate(req.taskDate());
        t.setPriority(req.priority());
        t.setCategoryId(req.categoryId());
        t.setStartTime(blankToNull(req.startTime()));
        t.setDeadlineTime(blankToNull(req.deadlineTime()));
        Task saved = taskRepo.save(t);
        log(userId, saved.getId(), "UPDATED", t.getStatus(), t.getStatus(), "Task details updated");
        return toDto(saved, categoryMap(userId));
    }

    @Transactional
    public TaskDtos.TaskDto updateStatus(UUID userId, UUID taskId, TaskDtos.UpdateStatusRequest req) {
        Task t = getOwnedTask(userId, taskId);
        String oldStatus = t.getStatus();
        String newStatus = req.status();
        t.setStatus(newStatus);
        if ("COMPLETED".equals(newStatus)) {
            t.setCompletedAt(Instant.now());
        } else {
            t.setCompletedAt(null);
        }
        Task saved = taskRepo.save(t);
        String note = (req.note() == null || req.note().isBlank())
                ? "Status changed from " + oldStatus + " to " + newStatus
                : req.note().trim();
        log(userId, saved.getId(), "STATUS_CHANGED", oldStatus, newStatus, note);
        return toDto(saved, categoryMap(userId));
    }

    @Transactional
    public void deleteTask(UUID userId, UUID taskId) {
        Task t = getOwnedTask(userId, taskId);
        trashService.snapshot(userId, "TASK", t.getId(), t.getTitle(), t.getTaskDate() + " · " + t.getStatus(), t);
        taskRepo.delete(t);
    }

    @Transactional
    public TaskDtos.TaskDto carryForward(UUID userId, UUID taskId, LocalDate targetDate) {
        Task original = getOwnedTask(userId, taskId);
        if ("COMPLETED".equals(original.getStatus())) {
            throw ApiException.badRequest("Completed tasks do not need to be carried forward.");
        }
        if (targetDate.equals(original.getTaskDate())) {
            throw ApiException.badRequest("Target date must be different from the original task date.");
        }

        // Preserve original record completely — only note carriedToDate for visibility
        original.setCarriedToDate(targetDate);
        taskRepo.save(original);
        log(userId, original.getId(), "CARRIED_FORWARD_SOURCE", original.getStatus(), original.getStatus(),
                "Copied to new task on " + targetDate);

        // Create a brand-new task record on the target date
        int nextOrder = taskRepo.findByUserIdAndTaskDateOrderBySortOrderAscCreatedAtAsc(userId, targetDate).size();
        Task copy = new Task();
        copy.setUserId(userId);
        copy.setCategoryId(original.getCategoryId());
        copy.setTitle(original.getTitle());
        copy.setDescription(original.getDescription());
        copy.setTaskDate(targetDate);
        copy.setPriority(original.getPriority());
        copy.setStatus("PENDING");
        copy.setStartTime(original.getStartTime());
        copy.setDeadlineTime(original.getDeadlineTime());
        copy.setSortOrder(nextOrder);
        copy.setCarriedFromTaskId(original.getId());
        copy.setRewardGranted(false);
        Task savedCopy = taskRepo.save(copy);
        log(userId, savedCopy.getId(), "CARRIED_FORWARD_NEW", null, "PENDING",
                "Carried forward from " + original.getTaskDate());
        return toDto(savedCopy, categoryMap(userId));
    }

    @Transactional
    public List<TaskDtos.TaskDto> reorder(UUID userId, LocalDate date, List<UUID> orderedIds) {
        List<Task> tasks = taskRepo.findByUserIdAndTaskDateOrderBySortOrderAscCreatedAtAsc(userId, date);
        Map<UUID, Task> map = new HashMap<>();
        tasks.forEach(t -> map.put(t.getId(), t));
        int order = 0;
        List<Task> updated = new ArrayList<>();
        if (orderedIds != null) {
            for (UUID id : orderedIds) {
                Task t = map.remove(id);
                if (t != null) {
                    t.setSortOrder(order++);
                    updated.add(t);
                }
            }
        }
        for (Task remaining : tasks) {
            if (map.containsKey(remaining.getId())) {
                remaining.setSortOrder(order++);
                updated.add(remaining);
            }
        }
        Map<UUID, TaskCategory> cats = categoryMap(userId);
        return taskRepo.saveAll(updated).stream().map(t -> toDto(t, cats)).toList();
    }

    @Transactional
    public TaskDtos.DailyReviewDto saveReview(UUID userId, TaskDtos.SaveReviewRequest req) {
        DailyPlan plan = planRepo.findByUserIdAndPlanDate(userId, req.planDate())
                .orElseGet(() -> {
                    DailyPlan p = new DailyPlan();
                    p.setUserId(userId);
                    p.setPlanDate(req.planDate());
                    return p;
                });
        plan.setReviewNote(req.reviewNote() == null ? "" : req.reviewNote().trim());
        plan.setReviewCompleted(req.markCompleted());
        if (req.markCompleted() && plan.getReviewedAt() == null) {
            plan.setReviewedAt(Instant.now());
        }
        planRepo.save(plan);
        return getDay(userId, req.planDate()).review();
    }

    @Transactional(readOnly = true)
    public List<TaskDtos.TaskLogDto> getLogs(UUID userId, UUID taskId) {
        getOwnedTask(userId, taskId);
        return logRepo.findByTaskIdAndUserIdOrderByCreatedAtDesc(taskId, userId)
                .stream().map(TaskDtos.TaskLogDto::from).toList();
    }

    @Transactional(readOnly = true)
    public TaskDtos.ReportDto getReport(UUID userId, LocalDate start, LocalDate end) {
        if (end.isBefore(start)) {
            throw ApiException.badRequest("End date cannot be before start date.");
        }
        List<Task> all = taskRepo.findByUserIdAndTaskDateBetweenOrderByTaskDateDescSortOrderAscCreatedAtAsc(userId, start, end);
        Map<LocalDate, List<Task>> byDate = all.stream()
                .collect(Collectors.groupingBy(Task::getTaskDate, TreeMap::new, Collectors.toList()));
        List<TaskDtos.PeriodBucketDto> breakdown = byDate.entrySet().stream()
                .sorted(Map.Entry.<LocalDate, List<Task>>comparingByKey().reversed())
                .map(e -> {
                    TaskDtos.TaskSummaryDto s = TaskDtos.TaskSummaryDto.fromTasks(e.getValue());
                    return new TaskDtos.PeriodBucketDto(e.getKey(), s.total(), s.completed(), s.pending(), s.notCompleted(), s.completionPercentage());
                }).toList();
        return new TaskDtos.ReportDto(start, end, TaskDtos.TaskSummaryDto.fromTasks(all), breakdown);
    }

    @Transactional(readOnly = true)
    public List<TaskDtos.TaskDto> getAllForExport(UUID userId) {
        Map<UUID, TaskCategory> cats = categoryMap(userId);
        return taskRepo.findByUserIdOrderByTaskDateDescSortOrderAscCreatedAtAsc(userId)
                .stream().map(t -> toDto(t, cats)).toList();
    }

    private Task getOwnedTask(UUID userId, UUID taskId) {
        return taskRepo.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> ApiException.notFound("Task not found."));
    }

    private void validateCategoryOwnership(UUID userId, UUID categoryId) {
        if (categoryId == null) return;
        categoryRepo.findByIdAndUserId(categoryId, userId)
                .orElseThrow(() -> ApiException.badRequest("Selected category was not found."));
    }

    private Map<UUID, TaskCategory> categoryMap(UUID userId) {
        return categoryRepo.findByUserIdOrderBySortOrderAscNameAsc(userId)
                .stream().collect(Collectors.toMap(TaskCategory::getId, c -> c));
    }

    private TaskDtos.TaskDto toDto(Task t, Map<UUID, TaskCategory> cats) {
        TaskCategory c = t.getCategoryId() != null ? cats.get(t.getCategoryId()) : null;
        return new TaskDtos.TaskDto(
                t.getId(),
                t.getCategoryId(),
                c != null ? c.getName() : "Uncategorized",
                c != null ? c.getColorHex() : "#64748B",
                t.getTitle(),
                t.getDescription() == null ? "" : t.getDescription(),
                t.getTaskDate(),
                t.getPriority(),
                t.getStatus(),
                t.getStartTime(),
                t.getDeadlineTime(),
                t.getSortOrder(),
                t.getCarriedFromTaskId(),
                t.getCarriedToDate(),
                t.getCompletedAt(),
                t.getCreatedAt(),
                t.getUpdatedAt()
        );
    }

    private void log(UUID userId, UUID taskId, String action, String oldStatus, String newStatus, String details) {
        TaskLog l = new TaskLog();
        l.setUserId(userId);
        l.setTaskId(taskId);
        l.setAction(action);
        l.setOldStatus(oldStatus);
        l.setNewStatus(newStatus);
        l.setDetails(details);
        logRepo.save(l);
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
