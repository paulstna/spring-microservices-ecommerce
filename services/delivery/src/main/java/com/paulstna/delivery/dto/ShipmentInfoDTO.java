package com.paulstna.delivery.dto;

import lombok.Builder;
import lombok.Data;

@Builder
@Data
public class ShipmentInfoDTO {
    private String status;
    private String trackingNumber;
    private String estimatedDeliveryDate;
}