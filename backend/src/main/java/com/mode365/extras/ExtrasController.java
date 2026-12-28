package com.mode365.extras;

import com.mode365.common.ApiException;
import com.mode365.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class ExtrasController {
    private final CustomThemeRepository themeRepo;
    private final CustomReminderRepository reminderRepo;
    private final CustomAchievementRepository achRepo;

    public ExtrasController(
            CustomThemeRepository themeRepo,
            CustomReminderRepository reminderRepo,
            CustomAchievementRepository achRepo
    ) {
        this.themeRepo = themeRepo;
        this.reminderRepo = reminderRepo;
        this.achRepo = achRepo;
    }

    // --- Custom Themes ---
    public record ThemePresetReq(
            @NotBlank @Size(max = 80) String name,
            @NotBlank @Pattern(regexp = "DARK|LIGHT|SYSTEM") String appearanceMode,
            @NotBlank @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String accentColor,
            @Size(max = 32) String backgroundStyle,
            @Size(max = 32) String cardStyle,
            @Size(max = 32) String sidebarStyle,
            @Size(max = 32) String borderStyle
    ) {}

    @GetMapping("/custom-themes")
    public List<CustomTheme> listThemes(@AuthenticationPrincipal UserPrincipal p) {
        return themeRepo.findByUserIdOrderByNameAsc(p.getId());
    }

    @PostMapping("/custom-themes")
    public ResponseEntity<CustomTheme> createTheme(@AuthenticationPrincipal UserPrincipal p, @Valid @RequestBody ThemePresetReq req) {
        if (themeRepo.findByUserIdAndNameIgnoreCase(p.getId(), req.name().trim()).isPresent()) {
            throw ApiException.conflict("A custom theme with this name already exists.");
        }
        CustomTheme t = new CustomTheme();
        t.setUserId(p.getId());
        applyTheme(t, req);
        return ResponseEntity.status(HttpStatus.CREATED).body(themeRepo.save(t));
    }

    @PutMapping("/custom-themes/{id}")
    public CustomTheme updateTheme(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id, @Valid @RequestBody ThemePresetReq req) {
        CustomTheme t = themeRepo.findByIdAndUserId(id, p.getId()).orElseThrow(() -> ApiException.notFound("Custom theme not found."));
        themeRepo.findByUserIdAndNameIgnoreCase(p.getId(), req.name().trim())
                .filter(other -> !other.getId().equals(id))
                .ifPresent(x -> { throw ApiException.conflict("Another custom theme already uses this name."); });
        applyTheme(t, req);
        return themeRepo.save(t);
    }

    @DeleteMapping("/custom-themes/{id}")
    public ResponseEntity<Void> deleteTheme(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        CustomTheme t = themeRepo.findByIdAndUserId(id, p.getId()).orElseThrow(() -> ApiException.notFound("Custom theme not found."));
        themeRepo.delete(t);
        return ResponseEntity.noContent().build();
    }

    private void applyTheme(CustomTheme t, ThemePresetReq r) {
        t.setName(r.name().trim());
        t.setAppearanceMode(r.appearanceMode());
        t.setAccentColor(r.accentColor().toUpperCase());
        t.setBackgroundStyle(nz(r.backgroundStyle(), "subtle-mesh"));
        t.setCardStyle(nz(r.cardStyle(), "elevated"));
        t.setSidebarStyle(nz(r.sidebarStyle(), "default"));
        t.setBorderStyle(nz(r.borderStyle(), "subtle"));
    }

    // --- Custom Reminders ---
    public record ReminderReq(
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$") String reminderTime,
            @Size(max = 40) String repeatRule,
            @Size(max = 40) String category,
            Boolean enabled,
            @Size(max = 400) String notes
    ) {}

    @GetMapping("/reminders")
    public List<CustomReminder> listReminders(@AuthenticationPrincipal UserPrincipal p) {
        return reminderRepo.findByUserIdOrderByReminderTimeAscCreatedAtAsc(p.getId());
    }

    @PostMapping("/reminders")
    public ResponseEntity<CustomReminder> createReminder(@AuthenticationPrincipal UserPrincipal p, @Valid @RequestBody ReminderReq req) {
        CustomReminder r = new CustomReminder();
        r.setUserId(p.getId());
        applyReminder(r, req);
        return ResponseEntity.status(HttpStatus.CREATED).body(reminderRepo.save(r));
    }

    @PutMapping("/reminders/{id}")
    public CustomReminder updateReminder(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id, @Valid @RequestBody ReminderReq req) {
        CustomReminder r = reminderRepo.findByIdAndUserId(id, p.getId()).orElseThrow(() -> ApiException.notFound("Reminder not found."));
        applyReminder(r, req);
        return reminderRepo.save(r);
    }

    @DeleteMapping("/reminders/{id}")
    public ResponseEntity<Void> deleteReminder(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        CustomReminder r = reminderRepo.findByIdAndUserId(id, p.getId()).orElseThrow(() -> ApiException.notFound("Reminder not found."));
        reminderRepo.delete(r);
        return ResponseEntity.noContent().build();
    }

    private void applyReminder(CustomReminder r, ReminderReq req) {
        r.setTitle(req.title().trim());
        r.setReminderTime(req.reminderTime());
        r.setRepeatRule(nz(req.repeatRule(), "DAILY"));
        r.setCategory(nz(req.category(), "General"));
        if (req.enabled() != null) r.setEnabled(req.enabled());
        r.setNotes(req.notes() == null ? "" : req.notes().trim());
    }

    // --- Custom Achievements ---
    public record CustomAchReq(
            @NotBlank @Size(max = 140) String title,
            @Size(max = 400) String description,
            @Size(max = 32) String iconName,
            @Size(max = 40) String category,
            Boolean unlocked
    ) {}

    @GetMapping("/achievements/custom")
    public List<CustomAchievement> listCustomAch(@AuthenticationPrincipal UserPrincipal p) {
        return achRepo.findByUserIdOrderByUnlockedDescCreatedAtDesc(p.getId());
    }

    @PostMapping("/achievements/custom")
    public ResponseEntity<CustomAchievement> createCustomAch(@AuthenticationPrincipal UserPrincipal p, @Valid @RequestBody CustomAchReq req) {
        CustomAchievement a = new CustomAchievement();
        a.setUserId(p.getId());
        applyAch(a, req);
        return ResponseEntity.status(HttpStatus.CREATED).body(achRepo.save(a));
    }

    @PutMapping("/achievements/custom/{id}")
    public CustomAchievement updateCustomAch(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id, @Valid @RequestBody CustomAchReq req) {
        CustomAchievement a = achRepo.findByIdAndUserId(id, p.getId()).orElseThrow(() -> ApiException.notFound("Custom achievement not found."));
        applyAch(a, req);
        return achRepo.save(a);
    }

    @DeleteMapping("/achievements/custom/{id}")
    public ResponseEntity<Void> deleteCustomAch(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        CustomAchievement a = achRepo.findByIdAndUserId(id, p.getId()).orElseThrow(() -> ApiException.notFound("Custom achievement not found."));
        achRepo.delete(a);
        return ResponseEntity.noContent().build();
    }

    private void applyAch(CustomAchievement a, CustomAchReq req) {
        a.setTitle(req.title().trim());
        a.setDescription(req.description() == null ? "" : req.description().trim());
        a.setIconName(nz(req.iconName(), "trophy"));
        a.setCategory(nz(req.category(), "Personal"));
        if (req.unlocked() != null) {
            boolean was = a.isUnlocked();
            a.setUnlocked(req.unlocked());
            if (req.unlocked() && (!was || a.getUnlockedAt() == null)) a.setUnlockedAt(Instant.now());
            else if (!req.unlocked()) a.setUnlockedAt(null);
        }
    }

    private String nz(String s, String def) { return (s == null || s.isBlank()) ? def : s.trim(); }
}
