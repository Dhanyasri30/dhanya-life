package com.mode365.motivation;

import com.mode365.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/quotes")
public class QuoteController {
    private final QuoteService quoteService;

    public QuoteController(QuoteService quoteService) {
        this.quoteService = quoteService;
    }

    @GetMapping("/daily")
    public ResponseEntity<QuoteDtos.QuoteDto> daily(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        LocalDate target = date != null ? date : LocalDate.now();
        return ResponseEntity.ok(quoteService.getDailyQuote(principal.getId(), target));
    }

    @GetMapping
    public ResponseEntity<List<QuoteDtos.QuoteDto>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "false") boolean favoritesOnly
    ) {
        return ResponseEntity.ok(quoteService.listQuotes(principal.getId(), category, favoritesOnly));
    }

    @PostMapping
    public ResponseEntity<QuoteDtos.QuoteDto> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody QuoteDtos.CreateQuoteRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(quoteService.createCustomQuote(principal.getId(), request));
    }

    @PostMapping("/{id}/favorite")
    public ResponseEntity<Map<String, Object>> toggleFavorite(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        boolean favorite = quoteService.toggleFavorite(principal.getId(), id);
        return ResponseEntity.ok(Map.of("quoteId", id, "favorite", favorite));
    }

    @PutMapping("/{id}")
    public ResponseEntity<QuoteDtos.QuoteDto> updateCustom(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody QuoteDtos.CreateQuoteRequest request
    ) {
        return ResponseEntity.ok(quoteService.updateCustomQuote(principal.getId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteCustom(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        quoteService.deleteCustomQuote(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Custom quote deleted."));
    }

    @GetMapping("/history")
    public ResponseEntity<List<QuoteDtos.QuoteHistoryItemDto>> history(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(quoteService.getHistory(principal.getId()));
    }
}
