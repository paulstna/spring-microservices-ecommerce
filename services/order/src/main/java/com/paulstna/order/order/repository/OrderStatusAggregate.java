package com.paulstna.order.order.repository;

import com.paulstna.order.order.model.OrderStatus;

import java.math.BigDecimal;

/**
 * Per-status rollup of a user's orders (count and summed amount), used to build
 * the account summary in a single grouped query.
 */
public interface OrderStatusAggregate {
    OrderStatus getStatus();

    long getCount();

    BigDecimal getTotal();
}
