package com.paulstna.delivery.event;

public interface ShipmentEventPublisher {
    void publishShipmentStatusChanged(ShipmentStatusChangedEvent event);
}