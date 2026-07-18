package com.paulstna.notification.repository;

import com.paulstna.notification.audit.config.JpaAuditingConfig;
import com.paulstna.notification.model.Notification;
import com.paulstna.notification.model.NotificationStatus;
import com.paulstna.notification.model.NotificationType;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Import;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Runs against a real PostgreSQL with the real Flyway migrations, because the H2 database
 * the other tests use cannot see the class of bug this guards against.
 *
 * <p>V1 pinned the notification types in a {@code CHECK} constraint. Adding a value to the
 * Java enum does not update it, and nothing else notices: H2 never had the constraint, and
 * {@code ddl-auto: validate} checks columns and types but not constraints. The same mistake
 * in the delivery service reached production, where every status change was rejected.
 *
 * <p>So every enum value is inserted here. A type added to Java without a migration fails
 * this test rather than the deployment.
 */
@DataJpaTest(properties = {
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        // The prod containers set this via SPRING_JPA_DATABASE_PLATFORM. Without it Hibernate
        // maps Instant to TIMESTAMP_UTC and validation rejects the migration's timestamptz.
        "spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(JpaAuditingConfig.class)
@Testcontainers
class NotificationRepositoryPostgresTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private TestEntityManager entityManager;

    @ParameterizedTest
    @EnumSource(NotificationType.class)
    void everyNotificationTypeSurvivesTheCheckConstraint(NotificationType type) {
        Notification saved = notificationRepository.saveAndFlush(notification(UUID.randomUUID(), type));

        assertThat(saved.getId()).isNotNull();
        assertThat(entityManager.find(Notification.class, saved.getId()).getType()).isEqualTo(type);
    }

    @Test
    void readAtRoundTripsAtMicrosecondPrecision() {
        Instant readAt = Instant.now().truncatedTo(ChronoUnit.MICROS);
        Notification notification = notification(UUID.randomUUID(), NotificationType.SHIPMENT_SHIPPED);
        notification.setReadAt(readAt);

        UUID id = notificationRepository.saveAndFlush(notification).getId();
        entityManager.clear();

        assertThat(entityManager.find(Notification.class, id).getReadAt()).isEqualTo(readAt);
    }

    @Test
    void findByIdAndUserId_isEmpty_whenTheNotificationBelongsToSomeoneElse() {
        UUID owner = UUID.randomUUID();
        Notification saved = notificationRepository.saveAndFlush(
                notification(UUID.randomUUID(), NotificationType.ORDER_CONFIRMED, owner));

        assertThat(notificationRepository.findByIdAndUserId(saved.getId(), owner)).isPresent();
        assertThat(notificationRepository.findByIdAndUserId(saved.getId(), UUID.randomUUID()))
                .isEqualTo(Optional.empty());
    }

    private Notification notification(UUID orderId, NotificationType type) {
        return notification(orderId, type, UUID.randomUUID());
    }

    private Notification notification(UUID orderId, NotificationType type, UUID userId) {
        Notification notification = new Notification();
        notification.setOrderId(orderId);
        notification.setUserId(userId);
        notification.setType(type);
        notification.setMessage("Message for " + type);
        notification.setStatus(NotificationStatus.SENT);
        return notification;
    }
}
