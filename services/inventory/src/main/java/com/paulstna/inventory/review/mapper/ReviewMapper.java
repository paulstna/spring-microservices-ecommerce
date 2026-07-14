package com.paulstna.inventory.review.mapper;

import com.paulstna.inventory.review.dto.ReviewRequestDTO;
import com.paulstna.inventory.review.dto.ReviewResponseDTO;
import com.paulstna.inventory.review.model.Review;
import lombok.experimental.UtilityClass;

@UtilityClass
public class ReviewMapper {

    public ReviewResponseDTO toResponse(Review review) {
        return ReviewResponseDTO.builder()
                .id(review.getId())
                .productId(review.getProductId())
                .userId(review.getUserId())
                .rating(review.getRating())
                .title(review.getTitle())
                .comment(review.getComment())
                .verifiedPurchase(review.isVerifiedPurchase())
                .createdAt(review.getCreatedAt())
                .updatedAt(review.getUpdatedAt())
                .build();
    }

    // productId, userId and verifiedPurchase are resolved by the service.
    public void applyContent(ReviewRequestDTO dto, Review review) {
        review.setRating(dto.getRating());
        review.setTitle(dto.getTitle());
        review.setComment(dto.getComment());
    }
}
