package com.mode365.settings;

import com.mode365.common.ApiException;
import com.mode365.extras.CustomTheme;
import com.mode365.extras.CustomThemeRepository;
import com.mode365.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api")
public class ThemeStudioController {
    private final SettingsService settingsService;
    private final UserSettingsRepository settingsRepo;
    private final CustomThemeRepository customThemeRepo;

    public ThemeStudioController(
            SettingsService settingsService,
            UserSettingsRepository settingsRepo,
            CustomThemeRepository customThemeRepo
    ) {
        this.settingsService = settingsService;
        this.settingsRepo = settingsRepo;
        this.customThemeRepo = customThemeRepo;
    }

    public record CustomThemeReq(
            @NotBlank @Size(max = 80) String name,
            @NotBlank @Pattern(regexp = "DARK|LIGHT|SYSTEM") String appearanceMode,
            @NotBlank @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String accentColor,
            @Size(max = 32) String backgroundStyle,
            @Size(max = 32) String cardStyle,
            @Size(max = 32) String sidebarStyle,
            @Size(max = 32) String borderStyle,
            @Size(max = 40) String interfaceStyle,
            @Size(max = 4000) String configJson
    ) {}

    @GetMapping("/settings/theme")
    public SettingsDtos.ThemeDto getSettingsTheme(@AuthenticationPrincipal UserPrincipal p) {
        return settingsService.getTheme(p.getId());
    }

    @PutMapping("/settings/theme")
    public SettingsDtos.ThemeDto updateSettingsTheme(
            @AuthenticationPrincipal UserPrincipal p,
            @Valid @RequestBody SettingsDtos.ThemeDto req,
            HttpServletRequest httpReq
    ) {
        return settingsService.updateTheme(p.getId(), req, httpReq.getRemoteAddr());
    }

    @GetMapping("/themes")
    public Map<String, Object> listAll(@AuthenticationPrincipal UserPrincipal p) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("active", settingsService.getTheme(p.getId()));
        res.put("customThemes", customThemeRepo.findByUserIdOrderByNameAsc(p.getId()));
        return res;
    }

    @GetMapping("/themes/custom")
    public List<CustomTheme> listCustom(@AuthenticationPrincipal UserPrincipal p) {
        return customThemeRepo.findByUserIdOrderByNameAsc(p.getId());
    }

    @PostMapping("/themes/custom")
    public ResponseEntity<CustomTheme> createCustom(
            @AuthenticationPrincipal UserPrincipal p,
            @Valid @RequestBody CustomThemeReq req
    ) {
        if (customThemeRepo.findByUserIdAndNameIgnoreCase(p.getId(), req.name().trim()).isPresent()) {
            throw ApiException.conflict("A custom theme with this name already exists.");
        }
        CustomTheme t = new CustomTheme();
        t.setUserId(p.getId());
        apply(t, req);
        return ResponseEntity.status(HttpStatus.CREATED).body(customThemeRepo.save(t));
    }

    @PutMapping("/themes/{id}")
    public CustomTheme updateCustom(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @Valid @RequestBody CustomThemeReq req
    ) {
        CustomTheme t = customThemeRepo.findByIdAndUserId(id, p.getId())
                .orElseThrow(() -> ApiException.notFound("Custom theme not found."));
        customThemeRepo.findByUserIdAndNameIgnoreCase(p.getId(), req.name().trim())
                .filter(other -> !other.getId().equals(id))
                .ifPresent(x -> { throw ApiException.conflict("Another custom theme already uses this name."); });
        apply(t, req);
        return customThemeRepo.save(t);
    }

    @DeleteMapping("/themes/{id}")
    @Transactional
    public ResponseEntity<Void> deleteCustom(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        CustomTheme t = customThemeRepo.findByIdAndUserId(id, p.getId())
                .orElseThrow(() -> ApiException.notFound("Custom theme not found."));
        UserSettings s = settingsService.getOrThrowSettings(p.getId());
        if (id.equals(s.getDefaultThemeId())) {
            s.setDefaultThemeId(null);
            settingsRepo.save(s);
        }
        customThemeRepo.delete(t);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/themes/{id}/default")
    @Transactional
    public CustomTheme setDefault(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        List<CustomTheme> all = customThemeRepo.findByUserIdOrderByNameAsc(p.getId());
        CustomTheme target = all.stream().filter(t -> t.getId().equals(id)).findFirst()
                .orElseThrow(() -> ApiException.notFound("Custom theme not found."));
        for (CustomTheme t : all) {
            t.setDefault(t.getId().equals(id));
        }
        customThemeRepo.saveAll(all);
        UserSettings s = settingsService.getOrThrowSettings(p.getId());
        s.setDefaultThemeId(id);
        settingsRepo.save(s);
        return target;
    }

    private void apply(CustomTheme t, CustomThemeReq r) {
        t.setName(r.name().trim());
        t.setAppearanceMode(r.appearanceMode());
        t.setAccentColor(r.accentColor().toUpperCase());
        t.setBackgroundStyle(nz(r.backgroundStyle(), "subtle-mesh"));
        t.setCardStyle(nz(r.cardStyle(), "elevated"));
        t.setSidebarStyle(nz(r.sidebarStyle(), "default"));
        t.setBorderStyle(nz(r.borderStyle(), "subtle"));
        t.setInterfaceStyle(nz(r.interfaceStyle(), "minimal"));
        t.setConfigJson(r.configJson());
    }

    private String nz(String s, String def) { return (s == null || s.isBlank()) ? def : s.trim(); }
}
