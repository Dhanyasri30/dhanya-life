package com.mode365.memories;

import com.mode365.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/memories")
public class MemoryController {
    private final MemoryService service;

    public MemoryController(MemoryService service) {
        this.service = service;
    }

    @GetMapping
    public List<MemoryDtos.MemoryDto> list(@AuthenticationPrincipal UserPrincipal p) {
        return service.listMemories(p.getId());
    }

    @GetMapping("/categories")
    public List<String> categories(@AuthenticationPrincipal UserPrincipal p) {
        return service.getCategories(p.getId());
    }

    @GetMapping("/search")
    public List<MemoryDtos.MemoryDto> search(
            @AuthenticationPrincipal UserPrincipal p,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) UUID albumId,
            @RequestParam(required = false) UUID tagId,
            @RequestParam(required = false) String people,
            @RequestParam(required = false) String place,
            @RequestParam(required = false) Boolean favoritesOnly
    ) {
        return service.searchMemories(p.getId(), q, date, month, year, category, albumId, tagId, people, place, favoritesOnly);
    }

    @GetMapping("/recap")
    public MemoryDtos.YearlyRecapDto recap(
            @AuthenticationPrincipal UserPrincipal p,
            @RequestParam(defaultValue = "2027") int year
    ) {
        return service.getYearlyRecap(p.getId(), year);
    }

    @GetMapping("/{id}")
    public MemoryDtos.MemoryDto get(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        return service.getMemory(p.getId(), id);
    }

    @PostMapping
    public ResponseEntity<MemoryDtos.MemoryDto> create(
            @AuthenticationPrincipal UserPrincipal p,
            @Valid @RequestBody MemoryDtos.MemoryRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createMemory(p.getId(), req));
    }

    @PutMapping("/{id}")
    public MemoryDtos.MemoryDto update(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @Valid @RequestBody MemoryDtos.MemoryRequest req
    ) {
        return service.updateMemory(p.getId(), id, req);
    }

    @PatchMapping("/{id}/favorite")
    public MemoryDtos.MemoryDto favorite(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @RequestBody MemoryDtos.FavoriteRequest req
    ) {
        return service.setFavorite(p.getId(), id, req.favorite());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        service.deleteMemory(p.getId(), id);
        return ResponseEntity.noContent().build();
    }

    // --- Photos ---
    @PostMapping(value = "/{id}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<List<MemoryDtos.MemoryPhotoDto>> uploadPhotos(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @RequestParam("files") MultipartFile[] files,
            @RequestParam(value = "captions", required = false) List<String> captions
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.uploadPhotos(p.getId(), id, files, captions));
    }

    @PutMapping("/{id}/photos/{photoId}")
    public MemoryDtos.MemoryPhotoDto updatePhoto(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @PathVariable UUID photoId,
            @Valid @RequestBody MemoryDtos.PhotoUpdateRequest req
    ) {
        return service.updatePhoto(p.getId(), id, photoId, req);
    }

    @PostMapping(value = "/{id}/photos/{photoId}/replace", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public MemoryDtos.MemoryPhotoDto replacePhoto(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @PathVariable UUID photoId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "caption", required = false) String caption
    ) {
        return service.replacePhoto(p.getId(), id, photoId, file, caption);
    }

    @DeleteMapping("/{id}/photos/{photoId}")
    public ResponseEntity<Void> deletePhoto(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @PathVariable UUID photoId
    ) {
        service.deletePhoto(p.getId(), id, photoId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/photos/{photoId}/content")
    public ResponseEntity<byte[]> getPhotoContent(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID photoId
    ) {
        MemoryService.PhotoBinary binary = service.getPhotoContent(p.getId(), photoId);
        MediaType mt = MediaType.parseMediaType(binary.contentType());
        return ResponseEntity.ok()
                .contentType(mt)
                .cacheControl(CacheControl.noCache().cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .body(binary.bytes());
    }

    // --- Album assignment (no file duplication) ---
    @PutMapping("/{id}/albums")
    public MemoryDtos.MemoryDto setAlbums(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @Valid @RequestBody MemoryDtos.AlbumAssignmentRequest req
    ) {
        return service.updateMemoryAlbums(p.getId(), id, req.albumIds());
    }

    @PostMapping("/{id}/albums/{albumId}")
    public MemoryDtos.MemoryDto addToAlbum(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @PathVariable UUID albumId
    ) {
        return service.addMemoryToAlbum(p.getId(), id, albumId);
    }

    @DeleteMapping("/{id}/albums/{albumId}")
    public ResponseEntity<Void> removeFromAlbum(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @PathVariable UUID albumId
    ) {
        service.removeMemoryFromAlbum(p.getId(), id, albumId);
        return ResponseEntity.noContent().build();
    }
}
