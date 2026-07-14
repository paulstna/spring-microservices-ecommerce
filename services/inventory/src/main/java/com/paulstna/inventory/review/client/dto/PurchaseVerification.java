package com.paulstna.inventory.review.client.dto;

/** Order service's answer to "has this user bought this product?". */
public record PurchaseVerification(boolean verified) {
}
