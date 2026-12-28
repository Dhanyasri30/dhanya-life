package com.mode365.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class UserDtos {
    private UserDtos() {}

    public record UserProfileDto(
            UUID id,
            String displayName,
            String email,
            String bio,
            String mission2027,
            String profilePictureUrl,
            String avatarPreset,
            String role,
            Instant lastLoginAt,
            Instant createdAt
    ) {
        public static UserProfileDto from(User u) {
            return new UserProfileDto(
                    u.getId(),
                    u.getDisplayName(),
                    u.getEmail(),
                    u.getBio() == null ? "" : u.getBio(),
                    u.getMission2027() == null ? "" : u.getMission2027(),
                    u.getProfilePictureUrl(),
                    u.getAvatarPreset(),
                    u.getRole(),
                    u.getLastLoginAt(),
                    u.getCreatedAt()
            );
        }
    }

    public record AvatarPresetRequest(@Size(max = 40) String avatarPreset) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Display name is required.")
            @Size(min = 2, max = 100, message = "Display name must be between 2 and 100 characters.")
            String displayName,
            @NotBlank(message = "Email is required.")
            @Email(message = "Enter a valid email address.")
            @Size(max = 180)
            String email,
            @Size(max = 500, message = "Bio cannot exceed 500 characters.")
            String bio,
            @Size(max = 500, message = "2027 mission cannot exceed 500 characters.")
            String mission2027
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required.")
            String currentPassword,
            @NotBlank(message = "New password is required.")
            @Size(min = 8, max = 128, message = "New password must be at least 8 characters.")
            String newPassword
    ) {}

    public record DeleteAccountRequest(
            @NotBlank(message = "Please enter your password to confirm account deletion.")
            String password
    ) {}
}
