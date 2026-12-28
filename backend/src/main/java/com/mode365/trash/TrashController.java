package com.mode365.trash;

import com.mode365.security.UserPrincipal;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/trash")
public class TrashController {
    private final TrashService service;

    public TrashController(TrashService service) {
        this.service = service;
    }

    @GetMapping
    public List<TrashService.TrashItemDto> list(@AuthenticationPrincipal UserPrincipal p) {
        return service.list(p.getId());
    }

    @PostMapping("/{id}/restore")
    public ResponseEntity<Void> restore(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        service.restore(p.getId(), id);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> permanentDelete(@AuthenticationPrincipal UserPrincipal p, @PathVariable UUID id) {
        service.permanentDelete(p.getId(), id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> emptyTrash(@AuthenticationPrincipal UserPrincipal p) {
        service.emptyTrash(p.getId());
        return ResponseEntity.noContent().build();
    }
}
