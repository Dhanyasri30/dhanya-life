package com.mode365.motivation;

import com.mode365.common.ApiException;
import com.mode365.trash.TrashService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class QuoteService {
    private final MotivationalQuoteRepository quoteRepo;
    private final UserFavoriteQuoteRepository favRepo;
    private final DailyQuoteHistoryRepository histRepo;
    private final TrashService trashService;

    public QuoteService(
            MotivationalQuoteRepository quoteRepo,
            UserFavoriteQuoteRepository favRepo,
            DailyQuoteHistoryRepository histRepo,
            TrashService trashService
    ) {
        this.quoteRepo = quoteRepo;
        this.favRepo = favRepo;
        this.histRepo = histRepo;
        this.trashService = trashService;
    }

    @Transactional
    public QuoteDtos.QuoteDto getDailyQuote(UUID userId, LocalDate date) {
        Set<UUID> favIds = favoriteIds(userId);
        Optional<DailyQuoteHistory> existing = histRepo.findByUserIdAndQuoteDate(userId, date);
        if (existing.isPresent()) {
            Optional<MotivationalQuote> q = quoteRepo.findById(existing.get().getQuoteId());
            if (q.isPresent()) return toDto(q.get(), favIds, date);
        }

        List<MotivationalQuote> available = quoteRepo.findAvailableForUser(userId);
        if (available.isEmpty()) {
            throw ApiException.notFound("No motivational quotes available.");
        }

        // Avoid repeating recently shown quotes
        Set<UUID> recentIds = histRepo.findByUserIdOrderByQuoteDateDesc(userId).stream()
                .limit(Math.max(0, available.size() - 1))
                .map(DailyQuoteHistory::getQuoteId)
                .collect(Collectors.toSet());

        List<MotivationalQuote> fresh = available.stream()
                .filter(q -> !recentIds.contains(q.getId()))
                .toList();
        List<MotivationalQuote> pool = fresh.isEmpty() ? available : fresh;

        int index = Math.floorMod(Objects.hash(userId, date), pool.size());
        MotivationalQuote chosen = pool.get(index);

        DailyQuoteHistory h = new DailyQuoteHistory();
        h.setUserId(userId);
        h.setQuoteDate(date);
        h.setQuoteId(chosen.getId());
        histRepo.save(h);

        return toDto(chosen, favIds, date);
    }

    @Transactional(readOnly = true)
    public List<QuoteDtos.QuoteDto> listQuotes(UUID userId, String category, boolean favoritesOnly) {
        Set<UUID> favIds = favoriteIds(userId);
        return quoteRepo.findAvailableForUser(userId).stream()
                .filter(q -> category == null || category.isBlank() || q.getCategory().equalsIgnoreCase(category))
                .filter(q -> !favoritesOnly || favIds.contains(q.getId()))
                .map(q -> toDto(q, favIds, null))
                .toList();
    }

    @Transactional
    public QuoteDtos.QuoteDto createCustomQuote(UUID userId, QuoteDtos.CreateQuoteRequest req) {
        MotivationalQuote q = new MotivationalQuote();
        q.setUserId(userId);
        q.setText(req.text().trim());
        q.setAuthor(req.author() == null || req.author().isBlank() ? "Me" : req.author().trim());
        q.setCategory(req.category() == null || req.category().isBlank() ? "Personal Development" : req.category().trim());
        q.setCustom(true);
        MotivationalQuote saved = quoteRepo.save(q);
        return toDto(saved, favoriteIds(userId), null);
    }

    @Transactional
    public boolean toggleFavorite(UUID userId, UUID quoteId) {
        MotivationalQuote q = quoteRepo.findById(quoteId)
                .orElseThrow(() -> ApiException.notFound("Quote not found."));
        if (q.getUserId() != null && !q.getUserId().equals(userId)) {
            throw ApiException.forbidden("Cannot favorite another user's custom quote.");
        }
        Optional<UserFavoriteQuote> existing = favRepo.findByUserIdAndQuoteId(userId, quoteId);
        if (existing.isPresent()) {
            favRepo.delete(existing.get());
            return false;
        }
        UserFavoriteQuote fav = new UserFavoriteQuote();
        fav.setUserId(userId);
        fav.setQuoteId(quoteId);
        favRepo.save(fav);
        return true;
    }

    @Transactional
    public QuoteDtos.QuoteDto updateCustomQuote(UUID userId, UUID quoteId, QuoteDtos.CreateQuoteRequest req) {
        MotivationalQuote q = quoteRepo.findByIdAndUserId(quoteId, userId)
                .orElseThrow(() -> ApiException.notFound("Custom quote not found."));
        q.setText(req.text().trim());
        q.setAuthor(req.author() == null || req.author().isBlank() ? "Me" : req.author().trim());
        q.setCategory(req.category() == null || req.category().isBlank() ? "Personal Development" : req.category().trim());
        return toDto(quoteRepo.save(q), favoriteIds(userId), null);
    }

    @Transactional
    public void deleteCustomQuote(UUID userId, UUID quoteId) {
        MotivationalQuote q = quoteRepo.findByIdAndUserId(quoteId, userId)
                .orElseThrow(() -> ApiException.notFound("Custom quote not found."));
        trashService.snapshot(userId, "CUSTOM_QUOTE", q.getId(), q.getText().length() > 80 ? q.getText().substring(0, 80) + "..." : q.getText(), q.getAuthor() + " · " + q.getCategory(), q);
        quoteRepo.delete(q);
    }

    @Transactional(readOnly = true)
    public List<QuoteDtos.QuoteHistoryItemDto> getHistory(UUID userId) {
        Set<UUID> favIds = favoriteIds(userId);
        Map<UUID, MotivationalQuote> qMap = quoteRepo.findAvailableForUser(userId).stream()
                .collect(Collectors.toMap(MotivationalQuote::getId, q -> q));
        return histRepo.findByUserIdOrderByQuoteDateDesc(userId).stream()
                .map(h -> {
                    MotivationalQuote q = qMap.get(h.getQuoteId());
                    return q == null ? null : new QuoteDtos.QuoteHistoryItemDto(h.getQuoteDate(), toDto(q, favIds, h.getQuoteDate()));
                })
                .filter(Objects::nonNull)
                .toList();
    }

    private Set<UUID> favoriteIds(UUID userId) {
        return favRepo.findByUserId(userId).stream()
                .map(UserFavoriteQuote::getQuoteId)
                .collect(Collectors.toSet());
    }

    private QuoteDtos.QuoteDto toDto(MotivationalQuote q, Set<UUID> favIds, LocalDate assignedDate) {
        return new QuoteDtos.QuoteDto(
                q.getId(), q.getText(), q.getAuthor(), q.getCategory(),
                q.isCustom(), favIds.contains(q.getId()), assignedDate
        );
    }
}
