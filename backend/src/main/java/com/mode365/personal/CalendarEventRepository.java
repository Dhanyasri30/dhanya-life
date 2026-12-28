package com.mode365.personal;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CalendarEventRepository extends JpaRepository<CalendarEvent, UUID> {
    List<CalendarEvent> findByUserIdAndEventDateBetweenOrderByEventDateAscStartTimeAsc(UUID userId, LocalDate start, LocalDate end);
    Optional<CalendarEvent> findByIdAndUserId(UUID id, UUID userId);
    List<CalendarEvent> findByUserIdOrderByEventDateDesc(UUID userId);
}
