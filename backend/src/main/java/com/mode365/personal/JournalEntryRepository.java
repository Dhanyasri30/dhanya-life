package com.mode365.personal;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface JournalEntryRepository extends JpaRepository<JournalEntry, UUID> {
    List<JournalEntry> findByUserIdOrderByEntryDateDescCreatedAtDesc(UUID userId);
    Optional<JournalEntry> findByIdAndUserId(UUID id, UUID userId);
}
