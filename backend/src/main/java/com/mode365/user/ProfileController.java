package com.mode365.user;

import com.mode365.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {
    private final UserService userService;

    public ProfileController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public UserDtos.UserProfileDto getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return UserDtos.UserProfileDto.from(userService.getOrThrow(principal.getId()));
    }

    @PutMapping
    public UserDtos.UserProfileDto updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UserDtos.UpdateProfileRequest req,
            HttpServletRequest httpReq
    ) {
        return userService.updateProfile(principal.getId(), req, httpReq.getRemoteAddr());
    }

    @PostMapping(value = "/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UserDtos.UserProfileDto uploadPhoto(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("file") MultipartFile file,
            HttpServletRequest httpReq
    ) {
        return userService.uploadProfilePhoto(principal.getId(), file, httpReq.getRemoteAddr());
    }

    @GetMapping("/photo/content")
    public ResponseEntity<byte[]> photoContent(@AuthenticationPrincipal UserPrincipal principal) {
        byte[] bytes = userService.loadProfilePhotoBytes(principal.getId());
        MediaType mt = MediaType.parseMediaType(userService.getProfilePhotoContentType(principal.getId()));
        return ResponseEntity.ok()
                .contentType(mt)
                .cacheControl(CacheControl.noCache().cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .body(bytes);
    }

    @PostMapping("/photo/remove")
    public UserDtos.UserProfileDto removePhotoPost(
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletRequest httpReq
    ) {
        return userService.removeProfilePhoto(principal.getId(), httpReq.getRemoteAddr());
    }

    @DeleteMapping("/photo")
    public UserDtos.UserProfileDto removePhotoDelete(
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletRequest httpReq
    ) {
        return userService.removeProfilePhoto(principal.getId(), httpReq.getRemoteAddr());
    }

    @PutMapping("/avatar-preset")
    public UserDtos.UserProfileDto setAvatarPreset(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UserDtos.AvatarPresetRequest req,
            HttpServletRequest httpReq
    ) {
        return userService.setAvatarPreset(principal.getId(), req.avatarPreset(), httpReq.getRemoteAddr());
    }
}
