package com.mode365.settings;

import com.mode365.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {
    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public ResponseEntity<SettingsDtos.SettingsResponse> get(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(settingsService.getSettings(principal.getId()));
    }

    @PutMapping
    public ResponseEntity<SettingsDtos.SettingsResponse> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SettingsDtos.UpdateSettingsRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(settingsService.updateSettings(principal.getId(), request, httpRequest.getRemoteAddr()));
    }
}
