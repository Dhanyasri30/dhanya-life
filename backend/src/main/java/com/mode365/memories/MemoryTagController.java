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
@RequestMapping("/api/memory-tags")
public class MemoryTagController {
    private final MemoryService service;

    public MemoryTagController(MemoryService service) {
        this.service = service;
    }

    @GetMapping
    public List<MemoryDtos.MemoryTagDto> list(@AuthenticationPrincipal UserPrincipal p) {
        return service.listTags(p.getId());
    }

    @PostMapping
    public ResponseEntity<MemoryDtos.MemoryTagDto> create(
            @AuthenticationPrincipal UserPrincipal p,
            @Valid @RequestBody MemoryDtos.TagRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createTag(p.getId(), req));
    }

    @PutMapping("/{id}")
    public MemoryDtos.MemoryTagDto update(
            @AuthenticationPrincipal UserPrincipal p,
            @PathVariable UUID id,
            @Valid @RequestBody MemoryDtos.TagRequest req
    ) {
        return service.updateTag(p.getId(), id, req);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        service.deleteTag(p.getId(), id);
        return ResponseEntity.noContent().build();
    }
}
