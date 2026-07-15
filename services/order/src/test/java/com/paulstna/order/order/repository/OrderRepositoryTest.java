package com.paulstna.order.order.repository;

import com.paulstna.order.audit.config.JpaAuditingConfig;
import com.paulstna.order.order.model.Order;
import com.paulstna.order.order.model.OrderStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Exercises the account/history queries against H2 (Flyway off: the migrations
 * are PostgreSQL-specific; the schema is generated from the entities).
 *
 * <p>JPA auditing is imported on purpose so the slice mirrors production (and is
 * not at the mercy of whether a full-context test already wired the shared
 * {@code AuditingEntityListener} in this JVM fork). Auditing stamps
 * {@code createdAt = now()} on insert, so {@link #persist} overwrites it with the
 * historical date each test needs via an explicit JPQL update.
 */
@DataJpaTest(properties = "spring.flyway.enabled=false")
@Import(JpaAuditingConfig.class)
class OrderRepositoryTest {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private TestEntityManager entityManager;

    private final UUID userId = UUID.randomUUID();
    private final UUID otherUser = UUID.randomUUID();
    private final Instant jan = Instant.parse("2026-01-10T00:00:00Z");
    private final Instant jun = Instant.parse("2026-06-10T00:00:00Z");
    private final Instant jul = Instant.parse("2026-07-10T00:00:00Z");

    @BeforeEach
    void setUp() {
        persist(userId, OrderStatus.CONFIRMED, "100.00", jan);
        persist(userId, OrderStatus.CONFIRMED, "50.00", jun);
        persist(userId, OrderStatus.CANCELLED, "30.00", jul);
        persist(otherUser, OrderStatus.CONFIRMED, "999.00", jul); // must never leak across users
        entityManager.clear();
    }

    @Test
    void findUserHistory_noFilters_returnsOnlyUserOrdersSortedByDateDesc() {
        Page<Order> page = orderRepository.findUserHistory(userId, null, null, null,
                PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "createdAt")));

        assertThat(page.getTotalElements()).isEqualTo(3);
        assertThat(page.getContent()).extracting(Order::getCreatedAt)
                .containsExactly(jul, jun, jan);
    }

    @Test
    void findUserHistory_filtersByStatus() {
        Page<Order> page = orderRepository.findUserHistory(userId, OrderStatus.CONFIRMED, null, null,
                PageRequest.of(0, 10));

        assertThat(page.getContent())
                .extracting(Order::getStatus)
                .containsOnly(OrderStatus.CONFIRMED);
        assertThat(page.getTotalElements()).isEqualTo(2);
    }

    @Test
    void findUserHistory_filtersByDateRange() {
        // [from, to): whole of June only -> the single June order.
        Instant from = Instant.parse("2026-06-01T00:00:00Z");
        Instant to = Instant.parse("2026-07-01T00:00:00Z");

        Page<Order> page = orderRepository.findUserHistory(userId, null, from, to, PageRequest.of(0, 10));

        assertThat(page.getContent()).extracting(Order::getCreatedAt).containsExactly(jun);
    }

    @Test
    void summarizeByUser_groupsCountsAndSumsPerStatus() {
        List<OrderStatusAggregate> rows = orderRepository.summarizeByUser(userId);

        assertThat(rows)
                .extracting(OrderStatusAggregate::getStatus, OrderStatusAggregate::getCount)
                .containsExactlyInAnyOrder(
                        org.assertj.core.groups.Tuple.tuple(OrderStatus.CONFIRMED, 2L),
                        org.assertj.core.groups.Tuple.tuple(OrderStatus.CANCELLED, 1L));

        BigDecimal confirmedTotal = rows.stream()
                .filter(r -> r.getStatus() == OrderStatus.CONFIRMED)
                .findFirst().orElseThrow().getTotal();
        assertThat(confirmedTotal).isEqualByComparingTo("150.00"); // 100 + 50
    }

    @Test
    void findLastOrderAt_returnsMostRecentCreatedAt() {
        assertThat(orderRepository.findLastOrderAt(userId)).isEqualTo(jul);
        assertThat(orderRepository.findLastOrderAt(UUID.randomUUID())).isNull();
    }

    private void persist(UUID user, OrderStatus status, String amount, Instant createdAt) {
        Order order = new Order();
        order.setUserId(user);
        order.setStatus(status);
        order.setTotalAmount(new BigDecimal(amount));
        order.setCurrency("USD");
        entityManager.persist(order);
        entityManager.flush();
        entityManager.getEntityManager()
                .createQuery("update Order o set o.createdAt = :ts where o.id = :id")
                .setParameter("ts", createdAt.truncatedTo(ChronoUnit.MILLIS))
                .setParameter("id", order.getId())
                .executeUpdate();
    }
}
