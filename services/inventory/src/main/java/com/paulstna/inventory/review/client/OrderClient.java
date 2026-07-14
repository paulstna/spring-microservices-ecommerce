package com.paulstna.inventory.review.client;

import com.paulstna.inventory.review.client.dto.PurchaseVerification;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.UUID;

@FeignClient(name = "order", path = "/api/v1/orders")
public interface OrderClient {

    @GetMapping("/purchases/exists")
    PurchaseVerification verifyPurchase(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestParam("userId") UUID userId,
            @RequestParam("productId") UUID productId);
}
