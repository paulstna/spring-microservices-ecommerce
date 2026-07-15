package com.paulstna.inventory.review.service;

import com.paulstna.inventory.product.dto.PageResponseDTO;
import com.paulstna.inventory.review.dto.RatingSummaryDTO;
import com.paulstna.inventory.review.dto.ReviewRequestDTO;
import com.paulstna.inventory.review.dto.ReviewResponseDTO;

import java.util.UUID;

public interface IReviewService {

    ReviewResponseDTO createReview(UUID productId, UUID userId, ReviewRequestDTO request,
                                   String correlationId);

    ReviewResponseDTO updateReview(UUID productId, UUID reviewId, UUID userId,
                                   ReviewRequestDTO request);

    void deleteReview(UUID productId, UUID reviewId, UUID userId);

    // Admin moderation: remove any review regardless of who wrote it.
    void moderateDeleteReview(UUID productId, UUID reviewId);

    PageResponseDTO<ReviewResponseDTO> getReviews(UUID productId, Integer rating,
                                                  int page, int size, String sort);

    RatingSummaryDTO getSummary(UUID productId);
}
