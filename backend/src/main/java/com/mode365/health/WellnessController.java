package com.mode365.health;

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

@RestController("wellnessController")
@RequestMapping("/api/health")
public class WellnessController {
    private final HealthService healthService;

    public WellnessController(HealthService healthService) {
        this.healthService = healthService;
    }

    // WATER
    @GetMapping("/water")
    public ResponseEntity<HealthDtos.WaterDayResponse> getWater(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(defaultValue = "7") int days
    ) {
        return ResponseEntity.ok(healthService.getWaterDay(principal.getId(), date, days));
    }

    @PostMapping("/water")
    public ResponseEntity<HealthDtos.WaterDto> addWater(@AuthenticationPrincipal UserPrincipal principal, @Valid @RequestBody HealthDtos.WaterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(healthService.addWater(principal.getId(), req));
    }

    @PutMapping("/water/{id}")
    public ResponseEntity<HealthDtos.WaterDto> updateWater(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id, @Valid @RequestBody HealthDtos.WaterRequest req) {
        return ResponseEntity.ok(healthService.updateWater(principal.getId(), id, req));
    }

    @DeleteMapping("/water/{id}")
    public ResponseEntity<Map<String, String>> deleteWater(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        healthService.deleteWater(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Water log deleted."));
    }

    // FITNESS
    @GetMapping("/fitness")
    public ResponseEntity<List<HealthDtos.FitnessDto>> listFitness(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(healthService.listFitness(principal.getId()));
    }

    @PostMapping("/fitness")
    public ResponseEntity<HealthDtos.FitnessDto> addFitness(@AuthenticationPrincipal UserPrincipal principal, @Valid @RequestBody HealthDtos.FitnessRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(healthService.addFitness(principal.getId(), req));
    }

    @PutMapping("/fitness/{id}")
    public ResponseEntity<HealthDtos.FitnessDto> updateFitness(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id, @Valid @RequestBody HealthDtos.FitnessRequest req) {
        return ResponseEntity.ok(healthService.updateFitness(principal.getId(), id, req));
    }

    @DeleteMapping("/fitness/{id}")
    public ResponseEntity<Map<String, String>> deleteFitness(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        healthService.deleteFitness(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Fitness log deleted."));
    }

    // SLEEP
    @GetMapping("/sleep")
    public ResponseEntity<List<HealthDtos.SleepDto>> listSleep(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(healthService.listSleep(principal.getId()));
    }

    @PostMapping("/sleep")
    public ResponseEntity<HealthDtos.SleepDto> addSleep(@AuthenticationPrincipal UserPrincipal principal, @Valid @RequestBody HealthDtos.SleepRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(healthService.addSleep(principal.getId(), req));
    }

    @PutMapping("/sleep/{id}")
    public ResponseEntity<HealthDtos.SleepDto> updateSleep(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id, @Valid @RequestBody HealthDtos.SleepRequest req) {
        return ResponseEntity.ok(healthService.updateSleep(principal.getId(), id, req));
    }

    @DeleteMapping("/sleep/{id}")
    public ResponseEntity<Map<String, String>> deleteSleep(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        healthService.deleteSleep(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Sleep log deleted."));
    }

    // WEIGHT
    @GetMapping("/weight")
    public ResponseEntity<HealthDtos.WeightSummaryResponse> getWeight(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(healthService.getWeightSummary(principal.getId()));
    }

    @PostMapping("/weight")
    public ResponseEntity<HealthDtos.WeightDto> addWeight(@AuthenticationPrincipal UserPrincipal principal, @Valid @RequestBody HealthDtos.WeightRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(healthService.addWeight(principal.getId(), req));
    }

    @PutMapping("/weight/{id}")
    public ResponseEntity<HealthDtos.WeightDto> updateWeight(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id, @Valid @RequestBody HealthDtos.WeightRequest req) {
        return ResponseEntity.ok(healthService.updateWeight(principal.getId(), id, req));
    }

    @DeleteMapping("/weight/{id}")
    public ResponseEntity<Map<String, String>> deleteWeight(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        healthService.deleteWeight(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Weight log deleted."));
    }

    // NUTRITION
    @GetMapping("/nutrition")
    public ResponseEntity<List<HealthDtos.MealDto>> listMeals(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(healthService.listMeals(principal.getId(), date));
    }

    @PostMapping("/nutrition")
    public ResponseEntity<HealthDtos.MealDto> addMeal(@AuthenticationPrincipal UserPrincipal principal, @Valid @RequestBody HealthDtos.MealRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(healthService.addMeal(principal.getId(), req));
    }

    @PutMapping("/nutrition/{id}")
    public ResponseEntity<HealthDtos.MealDto> updateMeal(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id, @Valid @RequestBody HealthDtos.MealRequest req) {
        return ResponseEntity.ok(healthService.updateMeal(principal.getId(), id, req));
    }

    @DeleteMapping("/nutrition/{id}")
    public ResponseEntity<Map<String, String>> deleteMeal(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        healthService.deleteMeal(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Meal log deleted."));
    }

    // MOOD
    @GetMapping("/mood")
    public ResponseEntity<List<HealthDtos.MoodDto>> listMoods(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(healthService.listMoods(principal.getId()));
    }

    @PostMapping("/mood")
    public ResponseEntity<HealthDtos.MoodDto> upsertMood(@AuthenticationPrincipal UserPrincipal principal, @Valid @RequestBody HealthDtos.MoodRequest req) {
        return ResponseEntity.ok(healthService.upsertMood(principal.getId(), req));
    }

    @DeleteMapping("/mood/{id}")
    public ResponseEntity<Map<String, String>> deleteMood(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        healthService.deleteMood(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Mood log deleted."));
    }
}
