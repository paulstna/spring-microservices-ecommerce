package com.paulstna.notification.event;

import java.time.Instant;
import java.util.UUID;

public record ShipmentStatusChangedEvent(
        UUID orderId, UUID userId, String status, String trackingNumber, Instant occurredAt) {
}