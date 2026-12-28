package com.mode365.user;

import com.mode365.audit.AuditService;
import com.mode365.common.ApiException;
import com.mode365.memories.PhotoStorageService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@Service
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final PhotoStorageService photoStorageService;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuditService auditService,
            PhotoStorageService photoStorageService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
        this.photoStorageService = photoStorageService;
    }

    @Transactional(readOnly = true)
    public User getOrThrow(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User account not found."));
    }

    @Transactional
    public UserDtos.UserProfileDto updateProfile(UUID userId, UserDtos.UpdateProfileRequest req, String ip) {
        User user = getOrThrow(userId);
        String normalizedEmail = req.email().trim().toLowerCase();
        if (!user.getEmail().equalsIgnoreCase(normalizedEmail)
                && userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw ApiException.conflict("An account with this email already exists.");
        }
        user.setDisplayName(req.displayName().trim());
        user.setEmail(normalizedEmail);
        user.setBio(req.bio() == null ? "" : req.bio().trim());
        user.setMission2027(req.mission2027() == null ? "" : req.mission2027().trim());
        User saved = userRepository.save(user);
        auditService.record(userId, "PROFILE_UPDATED", "users", userId.toString(), "Profile details updated", ip);
        return UserDtos.UserProfileDto.from(saved);
    }

    @Transactional
    public void changePassword(UUID userId, UserDtos.ChangePasswordRequest req, String ip) {
        User user = getOrThrow(userId);
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("Current password is incorrect.");
        }
        if (passwordEncoder.matches(req.newPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("New password must be different from your current password.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
        auditService.record(userId, "PASSWORD_CHANGED", "users", userId.toString(), "Password changed", ip);
    }

    @Transactional
    public UserDtos.UserProfileDto uploadProfilePhoto(UUID userId, MultipartFile file, String ip) {
        User user = getOrThrow(userId);
        UUID photoId = UUID.randomUUID();
        PhotoStorageService.StoredPhoto stored = photoStorageService.store(userId, photoId, file);
        String oldKey = user.getProfilePictureStorageKey();
        user.setProfilePictureStorageKey(stored.storageKey());
        user.setProfilePictureUrl("/api/profile/photo/content?v=" + System.currentTimeMillis());
        user.setAvatarPreset(null);
        User saved = userRepository.save(user);
        if (oldKey != null && !oldKey.isBlank()) {
            photoStorageService.delete("LOCAL", oldKey);
        }
        auditService.record(userId, "PROFILE_PHOTO_UPDATED", "users", userId.toString(), "Profile picture uploaded", ip);
        return UserDtos.UserProfileDto.from(saved);
    }

    @Transactional(readOnly = true)
    public byte[] loadProfilePhotoBytes(UUID userId) {
        User user = getOrThrow(userId);
        String key = user.getProfilePictureStorageKey();
        if (key == null || key.isBlank()) {
            throw ApiException.notFound("No profile picture uploaded.");
        }
        return photoStorageService.loadBytes("LOCAL", key);
    }

    @Transactional(readOnly = true)
    public String getProfilePhotoContentType(UUID userId) {
        User user = getOrThrow(userId);
        String key = user.getProfilePictureStorageKey();
        if (key == null) return "image/jpeg";
        String lower = key.toLowerCase();
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }

    @Transactional
    public UserDtos.UserProfileDto removeProfilePhoto(UUID userId, String ip) {
        User user = getOrThrow(userId);
        String oldKey = user.getProfilePictureStorageKey();
        user.setProfilePictureStorageKey(null);
        user.setProfilePictureUrl(null);
        User saved = userRepository.save(user);
        if (oldKey != null && !oldKey.isBlank()) {
            photoStorageService.delete("LOCAL", oldKey);
        }
        auditService.record(userId, "PROFILE_PHOTO_REMOVED", "users", userId.toString(), "Profile picture removed", ip);
        return UserDtos.UserProfileDto.from(saved);
    }

    @Transactional
    public UserDtos.UserProfileDto setAvatarPreset(UUID userId, String preset, String ip) {
        User user = getOrThrow(userId);
        String oldKey = user.getProfilePictureStorageKey();
        user.setAvatarPreset(preset == null || preset.isBlank() ? null : preset.trim());
        user.setProfilePictureStorageKey(null);
        user.setProfilePictureUrl(null);
        User saved = userRepository.save(user);
        if (oldKey != null && !oldKey.isBlank()) {
            photoStorageService.delete("LOCAL", oldKey);
        }
        auditService.record(userId, "AVATAR_PRESET_SET", "users", userId.toString(), "preset=" + preset, ip);
        return UserDtos.UserProfileDto.from(saved);
    }

    @Transactional
    public void deleteAccount(UUID userId, UserDtos.DeleteAccountRequest req, String ip) {
        User user = getOrThrow(userId);
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.badRequest("Password confirmation is incorrect.");
        }
        auditService.record(userId, "ACCOUNT_DELETED", "users", userId.toString(), "Account permanently deleted", ip);
        photoStorageService.deleteAllForUser(userId);
        userRepository.delete(user);
    }
}
