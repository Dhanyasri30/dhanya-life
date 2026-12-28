package com.mode365.motivation;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

public final class QuoteDtos {
    private QuoteDtos() {}

    public record QuoteDto(
            UUID id,
            String text,
            String author,
            String category,
            boolean custom,
            boolean favorite,
            LocalDate assignedDate
    ) {}

    public record CreateQuoteRequest(
            @NotBlank(message = "Quote text is required.")
            @Size(min = 5, max = 500, message = "Quote must be between 5 and 500 characters.")
            String text,
            @Size(max = 120) String author,
            @Size(max = 40) String category
    ) {}

    public record QuoteHistoryItemDto(
            LocalDate quoteDate,
            QuoteDto quote
    ) {}
}
