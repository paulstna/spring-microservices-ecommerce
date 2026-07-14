package com.paulstna.order.order.repository;

import com.paulstna.order.order.model.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface OrderRepository extends JpaRepository<Order, UUID> {
    List<Order> findByUserId(UUID userId);

    // A purchase counts as verified once its order is confirmed (payment charged
    // and shipment created) and it contains the given product.
    @Query("""
            SELECT COUNT(o) > 0 FROM Order o JOIN o.items i
            WHERE o.userId = :userId AND i.productId = :productId
              AND o.status = com.paulstna.order.order.model.OrderStatus.CONFIRMED
            """)
    boolean existsConfirmedPurchase(@Param("userId") UUID userId, @Param("productId") UUID productId);
}
