package com.mode365.personal;

import com.mode365.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class PersonalController {
    private final PersonalService service;

    public PersonalController(PersonalService service) {
        this.service = service;
    }

    // CALENDAR
    @GetMapping("/calendar")
    public ResponseEntity<List<PersonalDtos.CalendarItemDto>> calendar(
            @AuthenticationPrincipal UserPrincipal p,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end
    ) { return ResponseEntity.ok(service.getCalendarRange(p.getId(), start, end)); }

    @PostMapping("/calendar/events")
    public ResponseEntity<PersonalDtos.CalendarItemDto> createEvent(@AuthenticationPrincipal UserPrincipal p, @Valid @RequestBody PersonalDtos.EventRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createEvent(p.getId(), req));
    }

    @PutMapping("/calendar/events/{id}")
    public ResponseEntity<PersonalDtos.CalendarItemDto> updateEvent(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id, @Valid @RequestBody PersonalDtos.EventRequest req) {
        return ResponseEntity.ok(service.updateEvent(p.getId(), id, req));
    }

    @DeleteMapping("/calendar/events/{id}")
    public ResponseEntity<Map<String, String>> deleteEvent(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        service.deleteEvent(p.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Event deleted."));
    }

    // GOALS
    @GetMapping("/goals")
    public ResponseEntity<List<PersonalDtos.GoalDto>> goals(@AuthenticationPrincipal UserPrincipal p) {
        return ResponseEntity.ok(service.listGoals(p.getId()));
    }

    @PostMapping("/goals")
    public ResponseEntity<PersonalDtos.GoalDto> createGoal(@AuthenticationPrincipal UserPrincipal p, @Valid @RequestBody PersonalDtos.GoalRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createGoal(p.getId(), req));
    }

    @PutMapping("/goals/{id}")
    public ResponseEntity<PersonalDtos.GoalDto> updateGoal(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id, @Valid @RequestBody PersonalDtos.GoalRequest req) {
        return ResponseEntity.ok(service.updateGoal(p.getId(), id, req));
    }

    @DeleteMapping("/goals/{id}")
    public ResponseEntity<Map<String, String>> deleteGoal(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        service.deleteGoal(p.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Goal deleted."));
    }

    @PostMapping("/goals/{goalId}/milestones")
    public ResponseEntity<PersonalDtos.MilestoneDto> addMilestone(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID goalId, @Valid @RequestBody PersonalDtos.MilestoneRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addMilestone(p.getId(), goalId, req));
    }

    @PutMapping("/goals/milestones/{id}")
    public ResponseEntity<PersonalDtos.MilestoneDto> updateMilestone(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id, @Valid @RequestBody PersonalDtos.MilestoneRequest req) {
        return ResponseEntity.ok(service.updateMilestone(p.getId(), id, req));
    }

    @PatchMapping("/goals/milestones/{id}")
    public ResponseEntity<PersonalDtos.MilestoneDto> toggleMilestone(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id, @RequestBody Map<String, Boolean> body) {
        return ResponseEntity.ok(service.toggleMilestone(p.getId(), id, Boolean.TRUE.equals(body.get("completed"))));
    }

    @DeleteMapping("/goals/milestones/{id}")
    public ResponseEntity<Map<String, String>> deleteMilestone(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        service.deleteMilestone(p.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Milestone deleted."));
    }

    // HABITS
    @GetMapping("/habits")
    public ResponseEntity<List<PersonalDtos.HabitDto>> habits(
            @AuthenticationPrincipal UserPrincipal p,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) { return ResponseEntity.ok(service.listHabits(p.getId(), today != null ? today : LocalDate.now())); }

    @PostMapping("/habits")
    public ResponseEntity<PersonalDtos.HabitDto> createHabit(@AuthenticationPrincipal UserPrincipal p, @Valid @RequestBody PersonalDtos.HabitRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createHabit(p.getId(), req));
    }

    @PutMapping("/habits/{id}")
    public ResponseEntity<PersonalDtos.HabitDto> updateHabit(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id, @Valid @RequestBody PersonalDtos.HabitRequest req) {
        return ResponseEntity.ok(service.updateHabit(p.getId(), id, req));
    }

    @PostMapping("/habits/{id}/toggle")
    public ResponseEntity<Map<String, String>> toggleHabit(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id, @Valid @RequestBody PersonalDtos.HabitToggleRequest req) {
        service.toggleHabitLog(p.getId(), id, req);
        return ResponseEntity.ok(Map.of("message", "Habit log updated."));
    }

    @DeleteMapping("/habits/{id}")
    public ResponseEntity<Map<String, String>> deleteHabit(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        service.deleteHabit(p.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Habit deleted."));
    }

    // JOURNAL
    @GetMapping("/journal")
    public ResponseEntity<List<PersonalDtos.JournalDto>> journal(@AuthenticationPrincipal UserPrincipal p, @RequestParam(required = false) String q) {
        return ResponseEntity.ok(service.listJournal(p.getId(), q));
    }

    @PostMapping("/journal")
    public ResponseEntity<PersonalDtos.JournalDto> createJournal(@AuthenticationPrincipal UserPrincipal p, @Valid @RequestBody PersonalDtos.JournalRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createJournal(p.getId(), req));
    }

    @PutMapping("/journal/{id}")
    public ResponseEntity<PersonalDtos.JournalDto> updateJournal(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id, @Valid @RequestBody PersonalDtos.JournalRequest req) {
        return ResponseEntity.ok(service.updateJournal(p.getId(), id, req));
    }

    @DeleteMapping("/journal/{id}")
    public ResponseEntity<Map<String, String>> deleteJournal(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        service.deleteJournal(p.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Journal entry deleted."));
    }
}
