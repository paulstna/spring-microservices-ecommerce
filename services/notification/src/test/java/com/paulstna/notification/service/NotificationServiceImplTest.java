package com.paulstna.notification.service;

import com.paulstna.notification.dto.NotificationResponseDTO;
import com.paulstna.notification.event.OrderConfirmedEvent;
import com.paulstna.notification.event.ShipmentStatusChangedEvent;
import com.paulstna.notification.exception.ResourceNotFoundException;
import com.paulstna.notification.model.Notification;
import com.paulstna.notification.model.NotificationStatus;
import com.paulstna.notification.model.NotificationType;
import com.paulstna.notification.repository.NotificationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceImplTest {

    @Mock
    private NotificationRepository notificationRepository;
    @InjectMocks
    private NotificationServiceImpl service;

    @Test
    void handleOrderConfirmed_persistsSentNotification_whenNotProcessed() {
        UUID orderId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        OrderConfirmedEvent event = new OrderConfirmedEvent(orderId, userId, new BigDecimal("20.00"), Instant.now());
        when(notificationRepository.existsByOrderIdAndType(orderId, NotificationType.ORDER_CONFIRMED))
                .thenReturn(false);

        service.handleOrderConfirmed(event);

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());
        Notification saved = captor.getValue();
        assertThat(saved.getOrderId()).isEqualTo(orderId);
        assertThat(saved.getType()).isEqualTo(NotificationType.ORDER_CONFIRMED);
        assertThat(saved.getStatus()).isEqualTo(NotificationStatus.SENT);
    }

    @Test
    void handleOrderConfirmed_skips_whenAlreadyProcessed() {
        UUID orderId = UUID.randomUUID();
        OrderConfirmedEvent event = new OrderConfirmedEvent(orderId, UUID.randomUUID(), BigDecimal.TEN, Instant.now());
        when(notificationRepository.existsByOrderIdAndType(orderId, NotificationType.ORDER_CONFIRMED))
                .thenReturn(true);

        service.handleOrderConfirmed(event);

        verify(notificationRepository, never()).save(any());
    }

    @Test
    void handleShipmentStatusChanged_notifiesWithTrackingNumber_whenShipped() {
        UUID orderId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        when(notificationRepository.existsByOrderIdAndType(orderId, NotificationType.SHIPMENT_SHIPPED))
                .thenReturn(false);

        service.handleShipmentStatusChanged(shipmentEvent(orderId, userId, "SHIPPED", "TRK-42"));

        Notification saved = captureSaved();
        assertThat(saved.getOrderId()).isEqualTo(orderId);
        assertThat(saved.getUserId()).isEqualTo(userId);
        assertThat(saved.getType()).isEqualTo(NotificationType.SHIPMENT_SHIPPED);
        assertThat(saved.getMessage()).contains("TRK-42");
    }

    // The idempotency key is (orderId, type). Stubbing only the SHIPMENT_DELIVERED lookup
    // proves the two transitions do not share a key: were they one type, this stub would go
    // unused and strict stubbing would fail the test — which is exactly the bug where a
    // buyer is told their order shipped and never that it arrived.
    @Test
    void handleShipmentStatusChanged_notifiesDelivered_independentlyOfShipped() {
        UUID orderId = UUID.randomUUID();
        when(notificationRepository.existsByOrderIdAndType(orderId, NotificationType.SHIPMENT_DELIVERED))
                .thenReturn(false);

        service.handleShipmentStatusChanged(
                shipmentEvent(orderId, UUID.randomUUID(), "DELIVERED", "TRK-42"));

        assertThat(captureSaved().getType()).isEqualTo(NotificationType.SHIPMENT_DELIVERED);
    }

    @ParameterizedTest
    @ValueSource(strings = {"PENDING", "CREATED", "PREPARING", "IN_TRANSIT", "FAILED", "CANCELLED"})
    void handleShipmentStatusChanged_ignoresStatusesTheBuyerDidNotAskAbout(String status) {
        service.handleShipmentStatusChanged(
                shipmentEvent(UUID.randomUUID(), UUID.randomUUID(), status, "TRK-42"));

        verify(notificationRepository, never()).save(any());
        verify(notificationRepository, never()).existsByOrderIdAndType(any(), any());
    }

    @Test
    void handleShipmentStatusChanged_skips_whenAlreadyProcessed() {
        UUID orderId = UUID.randomUUID();
        when(notificationRepository.existsByOrderIdAndType(orderId, NotificationType.SHIPMENT_SHIPPED))
                .thenReturn(true);

        service.handleShipmentStatusChanged(
                shipmentEvent(orderId, UUID.randomUUID(), "SHIPPED", "TRK-42"));

        verify(notificationRepository, never()).save(any());
    }

    @Test
    void markAsRead_stampsReadAt_whenUnread() {
        UUID userId = UUID.randomUUID();
        Notification notification = unreadNotification(userId);
        when(notificationRepository.findByIdAndUserId(notification.getId(), userId))
                .thenReturn(Optional.of(notification));

        NotificationResponseDTO response = service.markAsRead(notification.getId(), userId);

        verify(notificationRepository).save(notification);
        assertThat(notification.getReadAt()).isNotNull();
        assertThat(response.getReadAt()).isEqualTo(notification.getReadAt());
    }

    // The column is TIMESTAMP(6). A nanosecond-precision Instant survives the write
    // response and then comes back truncated on the next read, so a client comparing the
    // two is told the timestamp moved when it did not.
    @Test
    void markAsRead_stampsAtTheColumnsPrecision_notTheJvms() {
        UUID userId = UUID.randomUUID();
        Notification notification = unreadNotification(userId);
        when(notificationRepository.findByIdAndUserId(notification.getId(), userId))
                .thenReturn(Optional.of(notification));

        service.markAsRead(notification.getId(), userId);

        assertThat(notification.getReadAt())
                .isEqualTo(notification.getReadAt().truncatedTo(ChronoUnit.MICROS));
    }

    @Test
    void markAsRead_keepsTheOriginalTimestamp_whenAlreadyRead() {
        UUID userId = UUID.randomUUID();
        Notification notification = unreadNotification(userId);
        Instant firstRead = Instant.now().minus(1, ChronoUnit.HOURS);
        notification.setReadAt(firstRead);
        when(notificationRepository.findByIdAndUserId(notification.getId(), userId))
                .thenReturn(Optional.of(notification));

        service.markAsRead(notification.getId(), userId);

        assertThat(notification.getReadAt()).isEqualTo(firstRead);
        verify(notificationRepository, never()).save(any());
    }

    @Test
    void markAsRead_isNotFound_whenTheNotificationBelongsToSomeoneElse() {
        UUID notificationId = UUID.randomUUID();
        UUID caller = UUID.randomUUID();
        when(notificationRepository.findByIdAndUserId(notificationId, caller))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.markAsRead(notificationId, caller))
                .isInstanceOf(ResourceNotFoundException.class);

        verify(notificationRepository, never()).save(any());
    }

    private ShipmentStatusChangedEvent shipmentEvent(
            UUID orderId, UUID userId, String status, String trackingNumber) {
        return new ShipmentStatusChangedEvent(orderId, userId, status, trackingNumber, Instant.now());
    }

    private Notification unreadNotification(UUID userId) {
        Notification notification = new Notification();
        notification.setId(UUID.randomUUID());
        notification.setOrderId(UUID.randomUUID());
        notification.setUserId(userId);
        notification.setType(NotificationType.SHIPMENT_SHIPPED);
        notification.setMessage("Your order has shipped.");
        notification.setStatus(NotificationStatus.SENT);
        return notification;
    }

    private Notification captureSaved() {
        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());
        return captor.getValue();
    }
}
