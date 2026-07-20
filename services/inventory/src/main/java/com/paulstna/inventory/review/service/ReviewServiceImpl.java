package com.paulstna.inventory.review.service;

import com.paulstna.inventory.common.exception.ForbiddenOperationException;
import com.paulstna.inventory.common.exception.ResourceAlreadyExistsException;
import com.paulstna.inventory.common.exception.ResourceNotFoundException;
import com.paulstna.inventory.product.dto.PageResponseDTO;
import com.paulstna.inventory.product.model.Product;
import com.paulstna.inventory.product.repository.ProductRepository;
import com.paulstna.inventory.product.service.IProductService;
import com.paulstna.inventory.review.client.OrderClient;
import com.paulstna.inventory.review.dto.RatingSummaryDTO;
import com.paulstna.inventory.review.dto.ReviewRequestDTO;
import com.paulstna.inventory.review.dto.ReviewResponseDTO;
import com.paulstna.inventory.review.mapper.ReviewMapper;
import com.paulstna.inventory.review.model.Review;
import com.paulstna.inventory.review.repository.RatingAggregate;
import com.paulstna.inventory.review.repository.RatingCount;
import com.paulstna.inventory.review.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReviewServiceImpl implements IReviewService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final int MIN_STARS = 1;
    private static final int MAX_STARS = 5;

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final IProductService productService;
    private final OrderClient orderClient;

    @Transactional
    @Override
    public ReviewResponseDTO createReview(UUID productId, UUID userId, ReviewRequestDTO request,
                                          String correlationId) {
        productService.getProductByIdOrThrow(productId); // 404 if missing/inactive
        if (reviewRepository.existsByProductIdAndUserId(productId, userId)) {
            throw new ResourceAlreadyExistsException("You have already reviewed this product");
        }
        if (!verifyPurchase(userId, productId, correlationId)) {
            throw new ForbiddenOperationException("Only customers who purchased this product can review it");
        }

        Review review = Review.builder()
                .productId(productId)
                .userId(userId)
                .verifiedPurchase(true)
                .build();
        ReviewMapper.applyContent(request, review);
        Review saved = reviewRepository.save(review);

        recomputeProductRating(productId);
        return ReviewMapper.toResponse(saved);
    }

    @Transactional
    @Override
    public ReviewResponseDTO updateReview(UUID productId, UUID reviewId, UUID userId,
                                          ReviewRequestDTO request) {
        Review review = getOwnedReview(productId, reviewId, userId);
        ReviewMapper.applyContent(request, review);
        Review saved = reviewRepository.save(review);

        recomputeProductRating(productId);
        return ReviewMapper.toResponse(saved);
    }

    @Transactional
    @Override
    public void deleteReview(UUID productId, UUID reviewId, UUID userId) {
        Review review = getOwnedReview(productId, reviewId, userId);
        reviewRepository.delete(review);
        recomputeProductRating(productId);
    }

    @Transactional
    @Override
    public void moderateDeleteReview(UUID productId, UUID reviewId) {
        Review review = reviewRepository.findByIdAndProductId(reviewId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found"));
        reviewRepository.delete(review);
        recomputeProductRating(productId);
    }

    @Override
    public PageResponseDTO<ReviewResponseDTO> getReviews(UUID productId, Integer rating,
                                                         int page, int size, String sort) {
        productService.getProductByIdOrThrow(productId);
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampSize(size), parseSort(sort));
        Page<Review> reviews = rating != null
                ? reviewRepository.findByProductIdAndRating(productId, rating, pageable)
                : reviewRepository.findByProductId(productId, pageable);
        return PageResponseDTO.from(reviews, ReviewMapper::toResponse);
    }

    @Override
    public RatingSummaryDTO getSummary(UUID productId) {
        productService.getProductByIdOrThrow(productId);
        RatingAggregate aggregate = reviewRepository.aggregateByProductId(productId);

        Map<Integer, Long> distribution = new LinkedHashMap<>();
        for (int star = MAX_STARS; star >= MIN_STARS; star--) {
            distribution.put(star, 0L);
        }
        for (RatingCount row : reviewRepository.countGroupedByRating(productId)) {
            distribution.put(row.getRating(), row.getCount());
        }
        return new RatingSummaryDTO(round(aggregate.getAverage()), aggregate.getCount(), distribution);
    }

    // ─── helpers ────────────────────────────────────────────────────────────

    private Review getOwnedReview(UUID productId, UUID reviewId, UUID userId) {
        Review review = reviewRepository.findByIdAndProductId(reviewId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found"));
        if (!review.getUserId().equals(userId)) {
            throw new ForbiddenOperationException("You can only modify your own review");
        }
        return review;
    }

    private boolean verifyPurchase(UUID userId, UUID productId, String correlationId) {
        try {
            return orderClient.verifyPurchase(correlationId, userId, productId).verified();
        } catch (Exception ex) {
            // Purchase is now a hard requirement to review, so fail closed: if order
            // is down we cannot prove the purchase and the review is rejected.
            log.warn("Could not verify purchase for user {} product {}: {}",
                    userId, productId, ex.getMessage());
            return false;
        }
    }

    private void recomputeProductRating(UUID productId) {
        RatingAggregate aggregate = reviewRepository.aggregateByProductId(productId);
        Product product = productRepository.findById(productId).orElse(null);
        if (product == null) {
            return;
        }
        product.setAverageRating(round(aggregate.getAverage()));
        product.setReviewCount((int) aggregate.getCount());
        productRepository.save(product);
    }

    private double round(Double value) {
        if (value == null) {
            return 0.0;
        }
        return Math.round(value * 10.0) / 10.0;
    }

    private int clampSize(int size) {
        return Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
    }

    private Sort parseSort(String sort) {
        if (sort == null) {
            return Sort.by(Sort.Direction.DESC, "createdAt");
        }
        return switch (sort) {
            case "highest" -> Sort.by(Sort.Order.desc("rating"), Sort.Order.desc("createdAt"));
            case "lowest" -> Sort.by(Sort.Order.asc("rating"), Sort.Order.desc("createdAt"));
            default -> Sort.by(Sort.Direction.DESC, "createdAt");
        };
    }
}
