package com.paulstna.delivery.dto;

import com.paulstna.delivery.model.DeliveryStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateDeliveryStatusRequestDTO {
    @NotNull(message = "status is required")
    private DeliveryStatus status;
}