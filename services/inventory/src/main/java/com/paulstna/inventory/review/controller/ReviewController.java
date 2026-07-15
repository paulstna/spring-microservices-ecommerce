package com.paulstna.inventory.review.controller;

import com.paulstna.inventory.product.dto.PageResponseDTO;
import com.paulstna.inventory.review.dto.RatingSummaryDTO;
import com.paulstna.inventory.review.dto.ReviewRequestDTO;
import com.paulstna.inventory.review.dto.ReviewResponseDTO;
import com.paulstna.inventory.review.service.IReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping(path = "/api/{version}/products/{productId}/reviews", version = "v1")
public class ReviewController {

    private final IReviewService reviewService;

    // Public: reading reviews and the rating summary needs no login.
    @GetMapping
    public ResponseEntity<PageResponseDTO<ReviewResponseDTO>> getReviews(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @PathVariable UUID productId,
            @RequestParam(required = false) Integer rating,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String sort) {
        return ResponseEntity.ok(reviewService.getReviews(productId, rating, page, size, sort));
    }

    @GetMapping("/summary")
    public ResponseEntity<RatingSummaryDTO> getSummary(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @PathVariable UUID productId) {
        return ResponseEntity.ok(reviewService.getSummary(productId));
    }

    // Writing a review requires an authenticated user (X-paulstna-User-ID).
    @PostMapping
    public ResponseEntity<ReviewResponseDTO> createReview(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId,
            @PathVariable UUID productId,
            @RequestBody @Valid ReviewRequestDTO request) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(reviewService.createReview(productId, userId, request, correlationId));
    }

    @PutMapping("/{reviewId}")
    public ResponseEntity<ReviewResponseDTO> updateReview(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId,
            @PathVariable UUID productId,
            @PathVariable UUID reviewId,
            @RequestBody @Valid ReviewRequestDTO request) {
        return ResponseEntity.ok(reviewService.updateReview(productId, reviewId, userId, request));
    }

    @DeleteMapping("/{reviewId}")
    public ResponseEntity<Void> deleteReview(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId,
            @PathVariable UUID productId,
            @PathVariable UUID reviewId) {
        reviewService.deleteReview(productId, reviewId, userId);
        return ResponseEntity.noContent().build();
    }

    // Admin moderation: delete any review (no ownership check). Gated to ADMIN at the gateway.
    @DeleteMapping("/{reviewId}/moderation")
    public ResponseEntity<Void> moderateReview(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @PathVariable UUID productId,
            @PathVariable UUID reviewId) {
        reviewService.moderateDeleteReview(productId, reviewId);
        return ResponseEntity.noContent().build();
    }
}
