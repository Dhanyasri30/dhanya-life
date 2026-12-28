package com.mode365.memories;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class MemoryDtos {
    private MemoryDtos() {}

    public static final List<String> DEFAULT_CATEGORIES = List.of(
            "College", "Friends", "Family", "Travel", "Events",
            "Achievements", "Projects", "Celebrations", "Personal", "Other"
    );

    public record MemoryRequest(
            @NotBlank @Size(max = 180) String title,
            @NotNull LocalDate eventDate,
            @NotBlank @Size(max = 4000) String description,
            @Size(max = 400) String peopleInvolved,
            @Size(max = 240) String locationText,
            @NotBlank @Size(max = 60) String category,
            @Size(max = 24) String mood,
            @Size(max = 4000) String personalNotes,
            Boolean favorite,
            List<UUID> albumIds,
            List<UUID> tagIds
    ) {}

    public record FavoriteRequest(boolean favorite) {}

    public record PhotoUpdateRequest(
            @Size(max = 400) String caption,
            @Min(0) @Max(500) Integer displayOrder
    ) {}

    public record AlbumAssignmentRequest(
            @NotNull List<UUID> albumIds
    ) {}

    public record AlbumRequest(
            @NotBlank @Size(max = 120) String name,
            @Size(max = 500) String description,
            UUID coverPhotoId
    ) {}

    public record TagRequest(
            @NotBlank @Size(max = 60) String name,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String colorHex
    ) {}

    public record MemoryPhotoDto(
            UUID id,
            UUID memoryId,
            String storageProvider,
            String photoUrl,
            String caption,
            String originalFilename,
            String contentType,
            long fileSizeBytes,
            int displayOrder,
            Instant uploadedAt
    ) {
        public static MemoryPhotoDto from(MemoryPhoto p) {
            return new MemoryPhotoDto(
                    p.getId(), p.getMemoryId(), p.getStorageProvider(), p.getPhotoUrl(),
                    p.getCaption() == null ? "" : p.getCaption(),
                    p.getOriginalFilename(), p.getContentType(), p.getFileSizeBytes(),
                    p.getDisplayOrder(), p.getUploadedAt()
            );
        }
    }

    public record MemoryTagDto(UUID id, String name, String colorHex) {
        public static MemoryTagDto from(MemoryTag t) {
            return new MemoryTagDto(t.getId(), t.getName(), t.getColorHex());
        }
    }

    public record MemoryAlbumSummaryDto(
            UUID id,
            String name,
            String description,
            UUID coverPhotoId,
            String coverPhotoUrl,
            int memoryCount,
            int photoCount,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record MemoryAlbumDetailDto(
            UUID id,
            String name,
            String description,
            UUID coverPhotoId,
            String coverPhotoUrl,
            List<MemoryDto> memories,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record MemoryDto(
            UUID id,
            String title,
            LocalDate eventDate,
            String description,
            String peopleInvolved,
            String locationText,
            String category,
            String mood,
            String personalNotes,
            boolean favorite,
            List<MemoryPhotoDto> photos,
            int photoCount,
            String featuredPhotoUrl,
            List<UUID> albumIds,
            List<MemoryTagDto> tags,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record MonthRecapDto(
            int month,
            String monthName,
            int memoryCount,
            int photoCount,
            List<MemoryPhotoDto> highlights
    ) {}

    public record YearlyRecapDto(
            int year,
            int totalMemories,
            int totalPhotos,
            int favoriteCount,
            List<MonthRecapDto> months,
            List<MonthRecapDto> mostMemorableMonths,
            List<MemoryDto> favoriteMemories,
            List<MemoryDto> recentMoments
    ) {}
}
