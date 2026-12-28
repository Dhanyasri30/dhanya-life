package com.mode365.user;

import com.mode365.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserDtos.UserProfileDto> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(UserDtos.UserProfileDto.from(userService.getOrThrow(principal.getId())));
    }

    @PutMapping("/me")
    public ResponseEntity<UserDtos.UserProfileDto> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UserDtos.UpdateProfileRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(userService.updateProfile(principal.getId(), request, httpRequest.getRemoteAddr()));
    }

    @PutMapping("/me/password")
    public ResponseEntity<Map<String, String>> changePassword(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UserDtos.ChangePasswordRequest request,
            HttpServletRequest httpRequest
    ) {
        userService.changePassword(principal.getId(), request, httpRequest.getRemoteAddr());
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    @DeleteMapping("/me")
    public ResponseEntity<Map<String, String>> deleteAccount(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UserDtos.DeleteAccountRequest request,
            HttpServletRequest httpRequest
    ) {
        userService.deleteAccount(principal.getId(), request, httpRequest.getRemoteAddr());
        return ResponseEntity.ok(Map.of("message", "Your account has been permanently deleted."));
    }
}
