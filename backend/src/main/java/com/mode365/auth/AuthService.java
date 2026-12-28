package com.mode365.auth;

import com.mode365.audit.AuditService;
import com.mode365.common.ApiException;
import com.mode365.security.JwtService;
import com.mode365.settings.SettingsDtos;
import com.mode365.settings.SettingsService;
import com.mode365.user.User;
import com.mode365.user.UserDtos;
import com.mode365.user.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SettingsService settingsService;
    private final AuditService auditService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            SettingsService settingsService,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.settingsService = settingsService;
        this.auditService = auditService;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest req, String ip) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists.");
        }
        User user = new User();
        user.setDisplayName(req.displayName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole("ROLE_USER");
        user.setAccountActive(true);
        user.setLastLoginAt(Instant.now());
        User saved = userRepository.save(user);

        settingsService.ensureDefaultsForUser(saved);
        SettingsDtos.SettingsResponse settings = settingsService.getSettings(saved.getId());
        String token = jwtService.generateToken(saved.getId(), saved.getEmail(), saved.getRole());

        auditService.record(saved.getId(), "USER_REGISTERED", "users", saved.getId().toString(),
                "New 365 MODE account created", ip);

        return new AuthDtos.AuthResponse(
                token, "Bearer", jwtService.getExpirationMs(), UserDtos.UserProfileDto.from(saved), settings
        );
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest req, String ip) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password."));
        if (!user.isAccountActive()) {
            throw ApiException.forbidden("This account is currently disabled.");
        }
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password.");
        }

        user.setLastLoginAt(Instant.now());
        User saved = userRepository.save(user);
        SettingsDtos.SettingsResponse settings = settingsService.getSettings(saved.getId());
        String token = jwtService.generateToken(saved.getId(), saved.getEmail(), saved.getRole());

        auditService.record(saved.getId(), "USER_LOGIN", "users", saved.getId().toString(), "User signed in", ip);

        return new AuthDtos.AuthResponse(
                token, "Bearer", jwtService.getExpirationMs(), UserDtos.UserProfileDto.from(saved), settings
        );
    }

    @Transactional
    public AuthDtos.SessionResponse getSession(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("User session is no longer valid."));
        SettingsDtos.SettingsResponse settings = settingsService.getSettings(user.getId());
        return new AuthDtos.SessionResponse(UserDtos.UserProfileDto.from(user), settings);
    }
}
