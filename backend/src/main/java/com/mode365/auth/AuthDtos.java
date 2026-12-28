package com.mode365.auth;

import com.mode365.settings.SettingsDtos;
import com.mode365.user.UserDtos;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Display name is required.")
            @Size(min = 2, max = 100, message = "Display name must be between 2 and 100 characters.")
            String displayName,
            @NotBlank(message = "Email is required.")
            @Email(message = "Please enter a valid email address.")
            @Size(max = 180)
            String email,
            @NotBlank(message = "Password is required.")
            @Size(min = 8, max = 128, message = "Password must be at least 8 characters long.")
            String password
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required.")
            @Email(message = "Please enter a valid email address.")
            String email,
            @NotBlank(message = "Password is required.")
            String password
    ) {}

    public record AuthResponse(
            String token,
            String tokenType,
            long expiresInMs,
            UserDtos.UserProfileDto user,
            SettingsDtos.SettingsResponse settings
    ) {}

    public record SessionResponse(
            UserDtos.UserProfileDto user,
            SettingsDtos.SettingsResponse settings
    ) {}
}
