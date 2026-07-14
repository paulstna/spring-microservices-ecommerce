package com.paulstna.inventory.review.dto;

import java.util.Map;

/**
 * Rating aggregate for a product page: average, total count and the star
 * histogram (how many reviews gave 1..5 stars).
 */
public record RatingSummaryDTO(double average, long count, Map<Integer, Long> distribution) {
}
