package com.paulstna.notification.listener;

import com.paulstna.notification.constants.NotificationTopics;
import com.paulstna.notification.event.ShipmentStatusChangedEvent;
import com.paulstna.notification.service.INotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class ShipmentEventListener {

    private final INotificationService notificationService;

    @KafkaListener(topics = NotificationTopics.SHIPMENT_STATUS_CHANGED,
            groupId = "${spring.kafka.consumer.group-id}")
    public void onShipmentStatusChanged(ShipmentStatusChangedEvent event) {
        log.info("Received shipment-status-changed event for order {} with status {}",
                event.orderId(), event.status());
        notificationService.handleShipmentStatusChanged(event);
    }
}
