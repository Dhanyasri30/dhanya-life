package com.mode365.rewards;

import com.mode365.security.UserPrincipal;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class GamificationController {
    private final GamificationService gamificationService;

    public GamificationController(GamificationService gamificationService) {
        this.gamificationService = gamificationService;
    }

    @GetMapping("/streaks")
    public ResponseEntity<GamificationService.StreaksResponse> streaks(
            @AuthenticationPrincipal UserPrincipal p,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ResponseEntity.ok(gamificationService.computeStreaks(p.getId(), today != null ? today : LocalDate.now()));
    }

    @GetMapping("/rewards")
    public ResponseEntity<GamificationService.RewardsResponse> rewards(@AuthenticationPrincipal UserPrincipal p) {
        return ResponseEntity.ok(gamificationService.syncAndGetRewards(p.getId()));
    }

    @PostMapping("/rewards/{id}/reverse")
    public ResponseEntity<GamificationService.RewardsResponse> reverseReward(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(gamificationService.reverseReward(p.getId(), id));
    }

    @GetMapping("/achievements")
    public ResponseEntity<List<GamificationService.AchievementDto>> achievements(
            @AuthenticationPrincipal UserPrincipal p,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ResponseEntity.ok(gamificationService.syncAndGetAchievements(p.getId(), today != null ? today : LocalDate.now()));
    }
}
