package com.mode365.extras;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CustomThemeRepository extends JpaRepository<CustomTheme, UUID> {
    List<CustomTheme> findByUserIdOrderByNameAsc(UUID userId);
    Optional<CustomTheme> findByIdAndUserId(UUID id, UUID userId);
    Optional<CustomTheme> findByUserIdAndNameIgnoreCase(UUID userId, String name);
}
