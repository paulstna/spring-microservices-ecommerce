package com.paulstna.order.order.repository;

import com.paulstna.order.audit.config.JpaAuditingConfig;
import com.paulstna.order.order.model.Order;
import com.paulstna.order.order.model.OrderStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Runs the filter queries against a real PostgreSQL, because {@link OrderRepositoryTest}
 * cannot: it uses H2, which is far more forgiving about untyped parameters.
 *
 * <p>The optional-filter idiom ({@code :param IS NULL OR column = :param}) binds the same
 * parameter twice, and the {@code IS NULL} occurrence carries no type. H2 shrugs; PostgreSQL
 * refuses with "could not determine data type of parameter", so these queries passed every
 * test and then failed against the production database. Flyway runs the real migration here,
 * so the schema is the production one too.
 */
@DataJpaTest(properties = {
        // Build the schema the way production does - Flyway migrations, not ddl-auto - so
        // the queries run against the real table definition.
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        // The prod containers set this via SPRING_JPA_DATABASE_PLATFORM. It matters: with the
        // dialect auto-detected instead, Hibernate maps Instant to TIMESTAMP_UTC and
        // validation rejects the migration's timestamptz columns.
        "spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(JpaAuditingConfig.class)
@Testcontainers
class OrderRepositoryPostgresTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private TestEntityManager entityManager;

    private final UUID userId = UUID.randomUUID();
    private final PageRequest page = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "createdAt"));

    @BeforeEach
    void setUp() {
        persist(userId, OrderStatus.CONFIRMED, "100.00");
        persist(userId, OrderStatus.CANCELLED, "30.00");
        persist(UUID.randomUUID(), OrderStatus.CONFIRMED, "999.00");
        entityManager.clear();
    }

    @Test
    void findUserHistory_noFilters_bindsNullParametersOnPostgres() {
        Page<Order> result = orderRepository.findUserHistory(userId, null, null, null, page);

        assertThat(result.getContent()).hasSize(2);
        assertThat(result.getContent()).allMatch(o -> o.getUserId().equals(userId));
    }

    @Test
    void findUserHistory_withFilters_bindsTypedParametersOnPostgres() {
        Instant from = Instant.now().minusSeconds(3600);
        Instant to = Instant.now().plusSeconds(3600);

        Page<Order> result = orderRepository.findUserHistory(userId, OrderStatus.CONFIRMED, from, to, page);

        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().getFirst().getStatus()).isEqualTo(OrderStatus.CONFIRMED);
    }

    @Test
    void findOrders_noFilters_bindsNullParametersOnPostgres() {
        Page<Order> result = orderRepository.findOrders(null, null, null, null, page);

        assertThat(result.getContent()).hasSize(3);
    }

    @Test
    void findOrders_withFilters_bindsTypedParametersOnPostgres() {
        Page<Order> result = orderRepository.findOrders(OrderStatus.CONFIRMED, userId, null, null, page);

        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().getFirst().getTotalAmount()).isEqualByComparingTo("100.00");
    }

    private void persist(UUID user, OrderStatus status, String amount) {
        Order order = new Order();
        order.setUserId(user);
        order.setStatus(status);
        order.setTotalAmount(new BigDecimal(amount));
        order.setCurrency("USD");
        entityManager.persist(order);
        entityManager.flush();
    }
}
