package com.paulstna.order.order.dto;

public record ShipmentInfoDTO(
        String status, String trackingNumber, String estimatedDeliveryDate) {
}
