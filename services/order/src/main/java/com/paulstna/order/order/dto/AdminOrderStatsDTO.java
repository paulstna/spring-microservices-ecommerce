package com.paulstna.order.order.dto;

import com.paulstna.order.order.model.OrderStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Store-wide metrics for the admin dashboard. Revenue only counts CONFIRMED
 * orders: money that was actually charged and shipped.
 */
public record AdminOrderStatsDTO(
        long totalOrders,
        BigDecimal totalRevenue,
        Map<OrderStatus, Long> ordersByStatus,
        List<TopProductDTO> topProducts) {

    public record TopProductDTO(
            UUID productId,
            String productName,
            long unitsSold,
            BigDecimal revenue) {
    }
}
