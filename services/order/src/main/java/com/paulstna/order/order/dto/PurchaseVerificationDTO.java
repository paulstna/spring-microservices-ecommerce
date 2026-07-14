package com.paulstna.order.order.dto;

/**
 * Answer to "has this user actually bought this product?", used by the review
 * service to stamp the verified-purchase badge on a review.
 */
public record PurchaseVerificationDTO(boolean verified) {
}
