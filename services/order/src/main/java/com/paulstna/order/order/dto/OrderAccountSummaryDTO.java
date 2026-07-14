package com.paulstna.order.order.dto;

import com.paulstna.order.order.model.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;

/**
 * Snapshot of a user's ordering activity for the account screen.
 *
 * @param totalOrders    orders placed in any state
 * @param totalSpent     money actually charged (sum of CONFIRMED orders)
 * @param lastOrderAt    when the most recent order was placed (null if none)
 * @param ordersByStatus complete histogram, every status present (0 when unused)
 */
public record OrderAccountSummaryDTO(
        long totalOrders,
        BigDecimal totalSpent,
        Instant lastOrderAt,
        Map<OrderStatus, Long> ordersByStatus) {
}
