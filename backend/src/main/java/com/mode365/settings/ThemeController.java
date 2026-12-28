package com.mode365.settings;

import com.mode365.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/theme")
public class ThemeController {
    private final SettingsService settingsService;

    public ThemeController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public ResponseEntity<SettingsDtos.ThemeDto> get(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(settingsService.getTheme(principal.getId()));
    }

    @PutMapping
    public ResponseEntity<SettingsDtos.ThemeDto> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SettingsDtos.ThemeDto request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(settingsService.updateTheme(principal.getId(), request, httpRequest.getRemoteAddr()));
    }
}
