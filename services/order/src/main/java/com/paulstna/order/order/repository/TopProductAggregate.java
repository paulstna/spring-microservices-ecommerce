package com.paulstna.order.order.repository;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Best-seller rollup across confirmed orders: units sold and revenue per
 * product, used by the admin dashboard.
 */
public interface TopProductAggregate {
    UUID getProductId();

    String getProductName();

    long getUnitsSold();

    BigDecimal getRevenue();
}
