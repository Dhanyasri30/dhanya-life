package com.mode365.memories;

import com.mode365.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/memory-albums")
public class MemoryAlbumController {
    private final MemoryService service;

    public MemoryAlbumController(MemoryService service) {
        this.service = service;
    }

    @GetMapping
    public List<MemoryDtos.MemoryAlbumSummaryDto> list(@AuthenticationPrincipal UserPrincipal p) {
        return service.listAlbums(p.getId());
    }

    @GetMapping("/{id}")
    public MemoryDtos.MemoryAlbumDetailDto detail(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        return service.getAlbumDetail(p.getId(), id);
    }

    @PostMapping
    public ResponseEntity<MemoryDtos.MemoryAlbumSummaryDto> create(
            @AuthenticationPrincipal UserPrincipal p,
            @Valid @RequestBody MemoryDtos.AlbumRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createAlbum(p.getId(), req));
    }

    @PutMapping("/{id}")
    public MemoryDtos.MemoryAlbumSummaryDto update(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @Valid @RequestBody MemoryDtos.AlbumRequest req
    ) {
        return service.updateAlbum(p.getId(), id, req);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        service.deleteAlbum(p.getId(), id);
        return ResponseEntity.noContent().build();
    }
}
