package com.paulstna.order.order.repository;

import com.paulstna.order.order.model.Order;
import com.paulstna.order.order.model.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface OrderRepository extends JpaRepository<Order, UUID> {

    // Order history with optional status and date-range filters (each filter is
    // skipped when its parameter is null). The date window is [from, to).
    //
    // The CASTs are load-bearing on PostgreSQL: an optional filter binds its parameter
    // twice, and the bare `:param IS NULL` occurrence carries no type, so Postgres gives up
    // with "could not determine data type of parameter". H2 infers it and stays quiet.
    @Query("""
            SELECT o FROM Order o
            WHERE o.userId = :userId
              AND (CAST(:status AS STRING) IS NULL OR o.status = :status)
              AND (CAST(:from AS INSTANT) IS NULL OR o.createdAt >= :from)
              AND (CAST(:to AS INSTANT) IS NULL OR o.createdAt < :to)
            """)
    Page<Order> findUserHistory(@Param("userId") UUID userId,
                                @Param("status") OrderStatus status,
                                @Param("from") Instant from,
                                @Param("to") Instant to,
                                Pageable pageable);

    // Admin order management: every user's orders, with the same optional filters
    // as the per-user history plus an optional userId filter. The window is [from, to).
    @Query("""
            SELECT o FROM Order o
            WHERE (CAST(:status AS STRING) IS NULL OR o.status = :status)
              AND (CAST(:userId AS java.util.UUID) IS NULL OR o.userId = :userId)
              AND (CAST(:from AS INSTANT) IS NULL OR o.createdAt >= :from)
              AND (CAST(:to AS INSTANT) IS NULL OR o.createdAt < :to)
            """)
    Page<Order> findOrders(@Param("status") OrderStatus status,
                           @Param("userId") UUID userId,
                           @Param("from") Instant from,
                           @Param("to") Instant to,
                           Pageable pageable);

    @Query("""
            SELECT o.status AS status, COUNT(o) AS count, SUM(o.totalAmount) AS total
            FROM Order o WHERE o.userId = :userId GROUP BY o.status
            """)
    List<OrderStatusAggregate> summarizeByUser(@Param("userId") UUID userId);

    // Store-wide per-status rollup for the admin dashboard.
    @Query("""
            SELECT o.status AS status, COUNT(o) AS count, SUM(o.totalAmount) AS total
            FROM Order o GROUP BY o.status
            """)
    List<OrderStatusAggregate> summarizeAll();

    // Best sellers across confirmed orders only: failed or cancelled orders never
    // shipped, so they don't count as sales.
    @Query("""
            SELECT i.productId AS productId, MAX(i.productName) AS productName,
                   SUM(i.quantity) AS unitsSold, SUM(i.subtotal) AS revenue
            FROM Order o JOIN o.items i
            WHERE o.status = com.paulstna.order.order.model.OrderStatus.CONFIRMED
            GROUP BY i.productId
            ORDER BY SUM(i.quantity) DESC
            """)
    List<TopProductAggregate> findTopProducts(Pageable pageable);

    @Query("SELECT MAX(o.createdAt) FROM Order o WHERE o.userId = :userId")
    Instant findLastOrderAt(@Param("userId") UUID userId);

    // A purchase counts as verified once its order is confirmed (payment charged
    // and shipment created) and it contains the given product.
    @Query("""
            SELECT COUNT(o) > 0 FROM Order o JOIN o.items i
            WHERE o.userId = :userId AND i.productId = :productId
              AND o.status = com.paulstna.order.order.model.OrderStatus.CONFIRMED
            """)
    boolean existsConfirmedPurchase(@Param("userId") UUID userId, @Param("productId") UUID productId);
}
