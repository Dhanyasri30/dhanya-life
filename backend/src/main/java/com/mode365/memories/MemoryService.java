package com.mode365.memories;

import com.mode365.common.ApiException;
import com.mode365.trash.TrashService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class MemoryService {
    private final MemoryRepository memoryRepo;
    private final MemoryPhotoRepository photoRepo;
    private final MemoryAlbumRepository albumRepo;
    private final MemoryAlbumItemRepository albumItemRepo;
    private final MemoryTagRepository tagRepo;
    private final MemoryTagRelationRepository tagRelRepo;
    private final PhotoStorageService storageService;
    private final TrashService trashService;
    private final int maxPhotosPerMemory;

    public MemoryService(
            MemoryRepository memoryRepo,
            MemoryPhotoRepository photoRepo,
            MemoryAlbumRepository albumRepo,
            MemoryAlbumItemRepository albumItemRepo,
            MemoryTagRepository tagRepo,
            MemoryTagRelationRepository tagRelRepo,
            PhotoStorageService storageService,
            TrashService trashService,
            @Value("${app.memories.max-photos-per-memory:20}") int maxPhotosPerMemory
    ) {
        this.memoryRepo = memoryRepo;
        this.photoRepo = photoRepo;
        this.albumRepo = albumRepo;
        this.albumItemRepo = albumItemRepo;
        this.tagRepo = tagRepo;
        this.tagRelRepo = tagRelRepo;
        this.storageService = storageService;
        this.trashService = trashService;
        this.maxPhotosPerMemory = maxPhotosPerMemory;
    }

    // --- MEMORIES CRUD ---
    @Transactional(readOnly = true)
    public List<MemoryDtos.MemoryDto> listMemories(UUID userId) {
        return toDtos(userId, memoryRepo.findByUserIdOrderByEventDateDescCreatedAtDesc(userId));
    }

    @Transactional(readOnly = true)
    public List<MemoryDtos.MemoryDto> searchMemories(
            UUID userId,
            String q,
            LocalDate date,
            Integer month,
            Integer year,
            String category,
            UUID albumId,
            UUID tagId,
            String people,
            String place,
            Boolean favoritesOnly
    ) {
        Set<UUID> albumMemoryIds = null;
        if (albumId != null) {
            albumMemoryIds = albumItemRepo.findByAlbumIdAndUserId(albumId, userId).stream()
                    .map(MemoryAlbumItem::getMemoryId).collect(Collectors.toSet());
        }
        Set<UUID> tagMemoryIds = null;
        if (tagId != null) {
            tagMemoryIds = tagRelRepo.findByUserId(userId).stream()
                    .filter(r -> tagId.equals(r.getTagId()))
                    .map(MemoryTagRelation::getMemoryId).collect(Collectors.toSet());
        }

        String qLower = blankToNull(q) == null ? null : q.trim().toLowerCase(Locale.ROOT);
        String catLower = blankToNull(category) == null ? null : category.trim().toLowerCase(Locale.ROOT);
        String peopleLower = blankToNull(people) == null ? null : people.trim().toLowerCase(Locale.ROOT);
        String placeLower = blankToNull(place) == null ? null : place.trim().toLowerCase(Locale.ROOT);

        final Set<UUID> fAlbum = albumMemoryIds;
        final Set<UUID> fTag = tagMemoryIds;

        List<Memory> matched = memoryRepo.findByUserIdOrderByEventDateDescCreatedAtDesc(userId).stream()
                .filter(m -> date == null || date.equals(m.getEventDate()))
                .filter(m -> year == null || m.getEventDate().getYear() == year)
                .filter(m -> month == null || m.getEventDate().getMonthValue() == month)
                .filter(m -> catLower == null || nz(m.getCategory()).toLowerCase(Locale.ROOT).equals(catLower))
                .filter(m -> !Boolean.TRUE.equals(favoritesOnly) || m.isFavorite())
                .filter(m -> fAlbum == null || fAlbum.contains(m.getId()))
                .filter(m -> fTag == null || fTag.contains(m.getId()))
                .filter(m -> peopleLower == null || nz(m.getPeopleInvolved()).toLowerCase(Locale.ROOT).contains(peopleLower))
                .filter(m -> placeLower == null || nz(m.getLocationText()).toLowerCase(Locale.ROOT).contains(placeLower))
                .filter(m -> {
                    if (qLower == null) return true;
                    return nz(m.getTitle()).toLowerCase(Locale.ROOT).contains(qLower)
                            || nz(m.getDescription()).toLowerCase(Locale.ROOT).contains(qLower)
                            || nz(m.getPersonalNotes()).toLowerCase(Locale.ROOT).contains(qLower)
                            || nz(m.getPeopleInvolved()).toLowerCase(Locale.ROOT).contains(qLower)
                            || nz(m.getLocationText()).toLowerCase(Locale.ROOT).contains(qLower)
                            || nz(m.getCategory()).toLowerCase(Locale.ROOT).contains(qLower);
                })
                .toList();
        return toDtos(userId, matched);
    }

    @Transactional(readOnly = true)
    public MemoryDtos.MemoryDto getMemory(UUID userId, UUID id) {
        Memory m = memoryRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Memory not found."));
        return toDtos(userId, List.of(m)).get(0);
    }

    @Transactional(readOnly = true)
    public List<String> getCategories(UUID userId) {
        LinkedHashSet<String> cats = new LinkedHashSet<>(MemoryDtos.DEFAULT_CATEGORIES);
        for (Memory m : memoryRepo.findByUserIdOrderByEventDateDescCreatedAtDesc(userId)) {
            if (m.getCategory() != null && !m.getCategory().isBlank()) {
                cats.add(m.getCategory().trim());
            }
        }
        return new ArrayList<>(cats);
    }

    @Transactional
    public MemoryDtos.MemoryDto createMemory(UUID userId, MemoryDtos.MemoryRequest req) {
        Memory m = new Memory();
        m.setUserId(userId);
        applyMemory(m, req);
        Memory saved = memoryRepo.save(m);
        if (req.albumIds() != null) syncAlbums(userId, saved.getId(), req.albumIds());
        if (req.tagIds() != null) syncTags(userId, saved.getId(), req.tagIds());
        return getMemory(userId, saved.getId());
    }

    @Transactional
    public MemoryDtos.MemoryDto updateMemory(UUID userId, UUID id, MemoryDtos.MemoryRequest req) {
        Memory m = memoryRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Memory not found."));
        applyMemory(m, req);
        memoryRepo.save(m);
        if (req.albumIds() != null) syncAlbums(userId, id, req.albumIds());
        if (req.tagIds() != null) syncTags(userId, id, req.tagIds());
        return getMemory(userId, id);
    }

    @Transactional
    public MemoryDtos.MemoryDto setFavorite(UUID userId, UUID id, boolean favorite) {
        Memory m = memoryRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Memory not found."));
        m.setFavorite(favorite);
        memoryRepo.save(m);
        return getMemory(userId, id);
    }

    @Transactional
    public void deleteMemory(UUID userId, UUID id) {
        Memory m = memoryRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Memory not found."));
        List<MemoryPhoto> photos = photoRepo.findByMemoryIdAndUserIdOrderByDisplayOrderAscUploadedAtAsc(id, userId);
        List<Map<String, Object>> photoSnaps = new ArrayList<>();
        for (MemoryPhoto p : photos) {
            clearAlbumCoverRefs(userId, p.getId());
            Map<String, Object> ps = new LinkedHashMap<>();
            ps.put("storageProvider", p.getStorageProvider());
            ps.put("storageKey", p.getStorageKey());
            ps.put("caption", p.getCaption());
            ps.put("originalFilename", p.getOriginalFilename());
            ps.put("contentType", p.getContentType());
            ps.put("fileSizeBytes", p.getFileSizeBytes());
            ps.put("displayOrder", p.getDisplayOrder());
            photoSnaps.add(ps);
            storageService.moveToTrash(p.getStorageProvider(), p.getStorageKey());
        }
        Map<String, Object> snap = new LinkedHashMap<>();
        snap.put("title", m.getTitle());
        snap.put("eventDate", m.getEventDate().toString());
        snap.put("description", m.getDescription());
        snap.put("peopleInvolved", m.getPeopleInvolved());
        snap.put("locationText", m.getLocationText());
        snap.put("category", m.getCategory());
        snap.put("mood", m.getMood());
        snap.put("personalNotes", m.getPersonalNotes());
        snap.put("favorite", m.isFavorite());
        snap.put("photos", photoSnaps);
        String summary = m.getEventDate() + " · " + m.getCategory() + (photos.isEmpty() ? "" : " (" + photos.size() + " photos)");
        trashService.snapshot(userId, "MEMORY", m.getId(), m.getTitle(), summary, snap);
        memoryRepo.delete(m);
    }

    // --- PHOTOS ---
    @Transactional
    public List<MemoryDtos.MemoryPhotoDto> uploadPhotos(UUID userId, UUID memoryId, MultipartFile[] files, List<String> captions) {
        memoryRepo.findByIdAndUserId(memoryId, userId)
                .orElseThrow(() -> ApiException.notFound("Memory not found."));
        if (files == null || files.length == 0) {
            throw ApiException.badRequest("Please select at least one photograph to upload.");
        }
        List<MemoryPhoto> existing = photoRepo.findByMemoryIdAndUserIdOrderByDisplayOrderAscUploadedAtAsc(memoryId, userId);
        if (existing.size() + files.length > maxPhotosPerMemory) {
            throw ApiException.badRequest("Maximum " + maxPhotosPerMemory + " photographs are allowed per memory.");
        }
        int nextOrder = existing.isEmpty() ? 0 : existing.get(existing.size() - 1).getDisplayOrder() + 1;
        List<MemoryDtos.MemoryPhotoDto> created = new ArrayList<>();
        for (int i = 0; i < files.length; i++) {
            MultipartFile file = files[i];
            UUID photoId = UUID.randomUUID();
            PhotoStorageService.StoredPhoto stored = storageService.store(userId, photoId, file);
            MemoryPhoto p = new MemoryPhoto();
            p.setId(photoId);
            p.setUserId(userId);
            p.setMemoryId(memoryId);
            p.setStorageProvider(stored.provider());
            p.setStorageKey(stored.storageKey());
            p.setPhotoUrl("/api/memories/photos/" + photoId + "/content");
            String cap = (captions != null && i < captions.size()) ? captions.get(i) : "";
            p.setCaption(nz(cap).length() > 400 ? nz(cap).substring(0, 400) : nz(cap));
            p.setOriginalFilename(stored.originalFilename());
            p.setContentType(stored.contentType());
            p.setFileSizeBytes(stored.fileSizeBytes());
            p.setDisplayOrder(nextOrder++);
            created.add(MemoryDtos.MemoryPhotoDto.from(photoRepo.save(p)));
        }
        return created;
    }

    @Transactional
    public MemoryDtos.MemoryPhotoDto updatePhoto(UUID userId, UUID memoryId, UUID photoId, MemoryDtos.PhotoUpdateRequest req) {
        MemoryPhoto p = photoRepo.findByIdAndMemoryIdAndUserId(photoId, memoryId, userId)
                .orElseThrow(() -> ApiException.notFound("Photograph not found."));
        if (req.caption() != null) p.setCaption(nz(req.caption()));
        if (req.displayOrder() != null) p.setDisplayOrder(req.displayOrder());
        return MemoryDtos.MemoryPhotoDto.from(photoRepo.save(p));
    }

    @Transactional
    public MemoryDtos.MemoryPhotoDto replacePhoto(UUID userId, UUID memoryId, UUID photoId, MultipartFile file, String caption) {
        MemoryPhoto p = photoRepo.findByIdAndMemoryIdAndUserId(photoId, memoryId, userId)
                .orElseThrow(() -> ApiException.notFound("Photograph not found."));
        UUID tempId = UUID.randomUUID();
        PhotoStorageService.StoredPhoto stored = storageService.store(userId, tempId, file);
        String oldProvider = p.getStorageProvider();
        String oldKey = p.getStorageKey();

        p.setStorageProvider(stored.provider());
        p.setStorageKey(stored.storageKey());
        p.setOriginalFilename(stored.originalFilename());
        p.setContentType(stored.contentType());
        p.setFileSizeBytes(stored.fileSizeBytes());
        if (caption != null) p.setCaption(nz(caption));
        MemoryPhoto saved = photoRepo.save(p);
        storageService.delete(oldProvider, oldKey);
        return MemoryDtos.MemoryPhotoDto.from(saved);
    }

    @Transactional
    public void deletePhoto(UUID userId, UUID memoryId, UUID photoId) {
        MemoryPhoto p = photoRepo.findByIdAndMemoryIdAndUserId(photoId, memoryId, userId)
                .orElseThrow(() -> ApiException.notFound("Photograph not found."));
        clearAlbumCoverRefs(userId, p.getId());
        photoRepo.delete(p);
        storageService.delete(p.getStorageProvider(), p.getStorageKey());
    }

    @Transactional(readOnly = true)
    public record PhotoBinary(String contentType, String originalFilename, byte[] bytes) {}

    @Transactional(readOnly = true)
    public PhotoBinary getPhotoContent(UUID userId, UUID photoId) {
        MemoryPhoto p = photoRepo.findByIdAndUserId(photoId, userId)
                .orElseThrow(() -> ApiException.notFound("Photograph not found."));
        byte[] bytes = storageService.loadBytes(p.getStorageProvider(), p.getStorageKey());
        return new PhotoBinary(p.getContentType(), p.getOriginalFilename(), bytes);
    }

    // --- ALBUMS ---
    @Transactional(readOnly = true)
    public List<MemoryDtos.MemoryAlbumSummaryDto> listAlbums(UUID userId) {
        List<MemoryAlbum> albums = albumRepo.findByUserIdOrderByNameAsc(userId);
        List<MemoryAlbumItem> allItems = albumItemRepo.findByUserId(userId);
        List<MemoryPhoto> allPhotos = photoRepo.findByUserIdOrderByDisplayOrderAscUploadedAtAsc(userId);

        Map<UUID, MemoryPhoto> photoById = allPhotos.stream().collect(Collectors.toMap(MemoryPhoto::getId, p -> p));
        Map<UUID, List<MemoryPhoto>> photosByMem = allPhotos.stream().collect(Collectors.groupingBy(MemoryPhoto::getMemoryId));
        Map<UUID, List<UUID>> memIdsByAlbum = allItems.stream()
                .collect(Collectors.groupingBy(MemoryAlbumItem::getAlbumId,
                        Collectors.mapping(MemoryAlbumItem::getMemoryId, Collectors.toList())));

        List<MemoryDtos.MemoryAlbumSummaryDto> out = new ArrayList<>();
        for (MemoryAlbum a : albums) {
            List<UUID> memIds = memIdsByAlbum.getOrDefault(a.getId(), List.of());
            int photoCount = 0;
            String fallbackCover = null;
            for (UUID mid : memIds) {
                List<MemoryPhoto> ps = photosByMem.getOrDefault(mid, List.of());
                photoCount += ps.size();
                if (fallbackCover == null && !ps.isEmpty()) fallbackCover = ps.get(0).getPhotoUrl();
            }
            String coverUrl = null;
            if (a.getCoverPhotoId() != null && photoById.containsKey(a.getCoverPhotoId())) {
                coverUrl = photoById.get(a.getCoverPhotoId()).getPhotoUrl();
            } else {
                coverUrl = fallbackCover;
            }
            out.add(new MemoryDtos.MemoryAlbumSummaryDto(
                    a.getId(), a.getName(), nz(a.getDescription()),
                    a.getCoverPhotoId(), coverUrl, memIds.size(), photoCount,
                    a.getCreatedAt(), a.getUpdatedAt()
            ));
        }
        return out;
    }

    @Transactional(readOnly = true)
    public MemoryDtos.MemoryAlbumDetailDto getAlbumDetail(UUID userId, UUID albumId) {
        MemoryAlbum a = albumRepo.findByIdAndUserId(albumId, userId)
                .orElseThrow(() -> ApiException.notFound("Album not found."));
        Set<UUID> memIds = albumItemRepo.findByAlbumIdAndUserId(albumId, userId).stream()
                .map(MemoryAlbumItem::getMemoryId).collect(Collectors.toSet());
        List<Memory> memories = memoryRepo.findByUserIdOrderByEventDateDescCreatedAtDesc(userId).stream()
                .filter(m -> memIds.contains(m.getId())).toList();
        List<MemoryDtos.MemoryDto> dtos = toDtos(userId, memories);
        String coverUrl = null;
        if (a.getCoverPhotoId() != null) {
            coverUrl = photoRepo.findByIdAndUserId(a.getCoverPhotoId(), userId).map(MemoryPhoto::getPhotoUrl).orElse(null);
        }
        if (coverUrl == null) {
            coverUrl = dtos.stream().map(MemoryDtos.MemoryDto::featuredPhotoUrl).filter(Objects::nonNull).findFirst().orElse(null);
        }
        return new MemoryDtos.MemoryAlbumDetailDto(
                a.getId(), a.getName(), nz(a.getDescription()),
                a.getCoverPhotoId(), coverUrl, dtos, a.getCreatedAt(), a.getUpdatedAt()
        );
    }

    @Transactional
    public MemoryDtos.MemoryAlbumSummaryDto createAlbum(UUID userId, MemoryDtos.AlbumRequest req) {
        String name = req.name().trim();
        if (albumRepo.findByUserIdAndNameIgnoreCase(userId, name).isPresent()) {
            throw ApiException.conflict("An album with this name already exists.");
        }
        MemoryAlbum a = new MemoryAlbum();
        a.setUserId(userId);
        a.setName(name);
        a.setDescription(nz(req.description()));
        a.setCoverPhotoId(validateCoverPhoto(userId, req.coverPhotoId()));
        MemoryAlbum saved = albumRepo.save(a);
        return listAlbums(userId).stream().filter(x -> x.id().equals(saved.getId())).findFirst().orElseThrow();
    }

    @Transactional
    public MemoryDtos.MemoryAlbumSummaryDto updateAlbum(UUID userId, UUID albumId, MemoryDtos.AlbumRequest req) {
        MemoryAlbum a = albumRepo.findByIdAndUserId(albumId, userId)
                .orElseThrow(() -> ApiException.notFound("Album not found."));
        String name = req.name().trim();
        albumRepo.findByUserIdAndNameIgnoreCase(userId, name)
                .filter(existing -> !existing.getId().equals(albumId))
                .ifPresent(x -> { throw ApiException.conflict("Another album already uses this name."); });
        a.setName(name);
        a.setDescription(nz(req.description()));
        a.setCoverPhotoId(validateCoverPhoto(userId, req.coverPhotoId()));
        albumRepo.save(a);
        return listAlbums(userId).stream().filter(x -> x.id().equals(albumId)).findFirst().orElseThrow();
    }

    @Transactional
    public void deleteAlbum(UUID userId, UUID albumId) {
        MemoryAlbum a = albumRepo.findByIdAndUserId(albumId, userId)
                .orElseThrow(() -> ApiException.notFound("Album not found."));
        albumItemRepo.deleteByAlbumIdAndUserId(albumId, userId);
        albumRepo.delete(a);
    }

    @Transactional
    public MemoryDtos.MemoryDto updateMemoryAlbums(UUID userId, UUID memoryId, List<UUID> albumIds) {
        memoryRepo.findByIdAndUserId(memoryId, userId)
                .orElseThrow(() -> ApiException.notFound("Memory not found."));
        syncAlbums(userId, memoryId, albumIds == null ? List.of() : albumIds);
        return getMemory(userId, memoryId);
    }

    @Transactional
    public MemoryDtos.MemoryDto addMemoryToAlbum(UUID userId, UUID memoryId, UUID albumId) {
        memoryRepo.findByIdAndUserId(memoryId, userId)
                .orElseThrow(() -> ApiException.notFound("Memory not found."));
        albumRepo.findByIdAndUserId(albumId, userId)
                .orElseThrow(() -> ApiException.notFound("Album not found."));
        if (albumItemRepo.findByAlbumIdAndMemoryIdAndUserId(albumId, memoryId, userId).isEmpty()) {
            MemoryAlbumItem item = new MemoryAlbumItem();
            item.setUserId(userId);
            item.setAlbumId(albumId);
            item.setMemoryId(memoryId);
            albumItemRepo.save(item);
        }
        return getMemory(userId, memoryId);
    }

    @Transactional
    public void removeMemoryFromAlbum(UUID userId, UUID memoryId, UUID albumId) {
        albumItemRepo.findByAlbumIdAndMemoryIdAndUserId(albumId, memoryId, userId)
                .ifPresent(albumItemRepo::delete);
    }

    // --- TAGS ---
    @Transactional(readOnly = true)
    public List<MemoryDtos.MemoryTagDto> listTags(UUID userId) {
        return tagRepo.findByUserIdOrderByNameAsc(userId).stream()
                .map(MemoryDtos.MemoryTagDto::from).toList();
    }

    @Transactional
    public MemoryDtos.MemoryTagDto createTag(UUID userId, MemoryDtos.TagRequest req) {
        String name = req.name().trim();
        Optional<MemoryTag> existing = tagRepo.findByUserIdAndNameIgnoreCase(userId, name);
        if (existing.isPresent()) {
            throw ApiException.conflict("Tag '" + name + "' already exists.");
        }
        MemoryTag t = new MemoryTag();
        t.setUserId(userId);
        t.setName(name);
        t.setColorHex(req.colorHex() == null || req.colorHex().isBlank() ? "#EC4899" : req.colorHex().toUpperCase(Locale.ROOT));
        return MemoryDtos.MemoryTagDto.from(tagRepo.save(t));
    }

    @Transactional
    public MemoryDtos.MemoryTagDto updateTag(UUID userId, UUID tagId, MemoryDtos.TagRequest req) {
        MemoryTag t = tagRepo.findByIdAndUserId(tagId, userId)
                .orElseThrow(() -> ApiException.notFound("Tag not found."));
        String name = req.name().trim();
        tagRepo.findByUserIdAndNameIgnoreCase(userId, name)
                .filter(other -> !other.getId().equals(tagId))
                .ifPresent(x -> { throw ApiException.conflict("Another tag already uses this name."); });
        t.setName(name);
        if (req.colorHex() != null && !req.colorHex().isBlank()) t.setColorHex(req.colorHex().toUpperCase(Locale.ROOT));
        return MemoryDtos.MemoryTagDto.from(tagRepo.save(t));
    }

    @Transactional
    public void deleteTag(UUID userId, UUID tagId) {
        MemoryTag t = tagRepo.findByIdAndUserId(tagId, userId)
                .orElseThrow(() -> ApiException.notFound("Tag not found."));
        tagRelRepo.deleteByTagIdAndUserId(tagId, userId);
        tagRepo.delete(t);
    }

    // --- RECAP ---
    @Transactional(readOnly = true)
    public MemoryDtos.YearlyRecapDto getYearlyRecap(UUID userId, int year) {
        LocalDate start = LocalDate.of(year, 1, 1);
        LocalDate end = LocalDate.of(year, 12, 31);
        List<Memory> memories = memoryRepo.findByUserIdAndEventDateBetweenOrderByEventDateDescCreatedAtDesc(userId, start, end);
        List<MemoryDtos.MemoryDto> dtos = toDtos(userId, memories);

        int totalPhotos = dtos.stream().mapToInt(MemoryDtos.MemoryDto::photoCount).sum();
        List<MemoryDtos.MemoryDto> favorites = dtos.stream().filter(MemoryDtos.MemoryDto::favorite).toList();

        Map<Integer, List<MemoryDtos.MemoryDto>> byMonth = dtos.stream()
                .collect(Collectors.groupingBy(m -> m.eventDate().getMonthValue()));

        List<MemoryDtos.MonthRecapDto> months = new ArrayList<>();
        for (int m = 1; m <= 12; m++) {
            List<MemoryDtos.MemoryDto> ms = byMonth.getOrDefault(m, List.of());
            int mPhotos = ms.stream().mapToInt(MemoryDtos.MemoryDto::photoCount).sum();
            List<MemoryDtos.MemoryPhotoDto> highlights = ms.stream()
                    .flatMap(x -> x.photos().stream())
                    .limit(6)
                    .toList();
            String name = Month.of(m).getDisplayName(TextStyle.FULL, Locale.ENGLISH);
            months.add(new MemoryDtos.MonthRecapDto(m, name, ms.size(), mPhotos, highlights));
        }

        List<MemoryDtos.MonthRecapDto> mostMemorable = months.stream()
                .filter(m -> m.memoryCount() > 0)
                .sorted(Comparator.comparingInt(MemoryDtos.MonthRecapDto::memoryCount).reversed()
                        .thenComparingInt(MemoryDtos.MonthRecapDto::photoCount).reversed())
                .limit(3)
                .toList();

        List<MemoryDtos.MemoryDto> recentMoments = dtos.stream().limit(8).toList();

        return new MemoryDtos.YearlyRecapDto(
                year, dtos.size(), totalPhotos, favorites.size(),
                months, mostMemorable, favorites, recentMoments
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> exportMetadata(UUID userId) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("memories", listMemories(userId));
        out.put("albums", listAlbums(userId));
        out.put("tags", listTags(userId));
        return out;
    }

    // --- HELPERS ---
    private void applyMemory(Memory m, MemoryDtos.MemoryRequest req) {
        m.setTitle(req.title().trim());
        m.setEventDate(req.eventDate());
        m.setDescription(req.description().trim());
        m.setPeopleInvolved(nz(req.peopleInvolved()));
        m.setLocationText(nz(req.locationText()));
        m.setCategory(req.category().trim());
        m.setMood(blankToNull(req.mood()));
        m.setPersonalNotes(nz(req.personalNotes()));
        if (req.favorite() != null) m.setFavorite(req.favorite());
    }

    private void syncAlbums(UUID userId, UUID memoryId, List<UUID> requestedAlbumIds) {
        Set<UUID> validAlbumIds = new LinkedHashSet<>();
        for (UUID aid : requestedAlbumIds) {
            if (aid != null && albumRepo.findByIdAndUserId(aid, userId).isPresent()) {
                validAlbumIds.add(aid);
            }
        }
        albumItemRepo.deleteByMemoryIdAndUserId(memoryId, userId);
        albumItemRepo.flush();
        for (UUID aid : validAlbumIds) {
            MemoryAlbumItem item = new MemoryAlbumItem();
            item.setUserId(userId);
            item.setAlbumId(aid);
            item.setMemoryId(memoryId);
            albumItemRepo.save(item);
        }
    }

    private void syncTags(UUID userId, UUID memoryId, List<UUID> requestedTagIds) {
        Set<UUID> validTagIds = new LinkedHashSet<>();
        for (UUID tid : requestedTagIds) {
            if (tid != null && tagRepo.findByIdAndUserId(tid, userId).isPresent()) {
                validTagIds.add(tid);
            }
        }
        tagRelRepo.deleteByMemoryIdAndUserId(memoryId, userId);
        tagRelRepo.flush();
        for (UUID tid : validTagIds) {
            MemoryTagRelation rel = new MemoryTagRelation();
            rel.setUserId(userId);
            rel.setMemoryId(memoryId);
            rel.setTagId(tid);
            tagRelRepo.save(rel);
        }
    }

    private void clearAlbumCoverRefs(UUID userId, UUID photoId) {
        for (MemoryAlbum a : albumRepo.findByUserIdAndCoverPhotoId(userId, photoId)) {
            a.setCoverPhotoId(null);
            albumRepo.save(a);
        }
    }

    private UUID validateCoverPhoto(UUID userId, UUID coverPhotoId) {
        if (coverPhotoId == null) return null;
        return photoRepo.findByIdAndUserId(coverPhotoId, userId)
                .map(MemoryPhoto::getId)
                .orElseThrow(() -> ApiException.badRequest("Selected cover photo was not found."));
    }

    private List<MemoryDtos.MemoryDto> toDtos(UUID userId, List<Memory> memories) {
        if (memories.isEmpty()) return List.of();
        Map<UUID, List<MemoryPhoto>> photosByMem = photoRepo
                .findByUserIdOrderByDisplayOrderAscUploadedAtAsc(userId).stream()
                .collect(Collectors.groupingBy(MemoryPhoto::getMemoryId));
        Map<UUID, List<UUID>> albumsByMem = albumItemRepo.findByUserId(userId).stream()
                .collect(Collectors.groupingBy(MemoryAlbumItem::getMemoryId,
                        Collectors.mapping(MemoryAlbumItem::getAlbumId, Collectors.toList())));
        Map<UUID, MemoryTagDtoPair> tagsById = tagRepo.findByUserIdOrderByNameAsc(userId).stream()
                .collect(Collectors.toMap(MemoryTag::getId, t -> new MemoryTagDtoPair(MemoryDtos.MemoryTagDto.from(t))));
        Map<UUID, List<UUID>> tagIdsByMem = tagRelRepo.findByUserId(userId).stream()
                .collect(Collectors.groupingBy(MemoryTagRelation::getMemoryId,
                        Collectors.mapping(MemoryTagRelation::getTagId, Collectors.toList())));

        List<MemoryDtos.MemoryDto> out = new ArrayList<>();
        for (Memory m : memories) {
            List<MemoryDtos.MemoryPhotoDto> photos = photosByMem.getOrDefault(m.getId(), List.of()).stream()
                    .map(MemoryDtos.MemoryPhotoDto::from).toList();
            List<MemoryDtos.MemoryTagDto> tags = tagIdsByMem.getOrDefault(m.getId(), List.of()).stream()
                    .map(tagsById::get)
                    .filter(Objects::nonNull)
                    .map(MemoryTagDtoPair::dto)
                    .sorted(Comparator.comparing(MemoryDtos.MemoryTagDto::name))
                    .toList();
            List<UUID> albumIds = albumsByMem.getOrDefault(m.getId(), List.of());
            String featured = photos.isEmpty() ? null : photos.get(0).photoUrl();
            out.add(new MemoryDtos.MemoryDto(
                    m.getId(), m.getTitle(), m.getEventDate(), nz(m.getDescription()),
                    nz(m.getPeopleInvolved()), nz(m.getLocationText()),
                    m.getCategory(), nz(m.getMood()), nz(m.getPersonalNotes()),
                    m.isFavorite(), photos, photos.size(), featured,
                    albumIds, tags, m.getCreatedAt(), m.getUpdatedAt()
            ));
        }
        return out;
    }

    private record MemoryTagDtoPair(MemoryDtos.MemoryTagDto dto) {}
    private String nz(String s) { return s == null ? "" : s.trim(); }
    private String blankToNull(String s) { return (s == null || s.isBlank()) ? null : s.trim(); }
}
