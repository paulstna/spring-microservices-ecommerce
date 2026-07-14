package com.paulstna.inventory.review.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReviewResponseDTO {

    private UUID id;
    private UUID productId;
    private UUID userId;
    private int rating;
    private String title;
    private String comment;
    private boolean verifiedPurchase;
    private Instant createdAt;
    private Instant updatedAt;
}
