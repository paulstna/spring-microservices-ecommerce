package com.paulstna.order.saga.client;

import com.paulstna.order.saga.client.dto.DeliveryCreateRequest;
import com.paulstna.order.saga.client.dto.DeliveryOperationResult;
import com.paulstna.order.saga.client.dto.DeliveryStatus;
import com.paulstna.order.saga.client.dto.PaymentAuthorizeRequest;
import com.paulstna.order.saga.client.dto.PaymentOperationRequest;
import com.paulstna.order.saga.client.dto.PaymentOperationResult;
import com.paulstna.order.saga.client.dto.PaymentStatus;
import com.paulstna.order.saga.client.dto.StockReservationRequest;
import com.paulstna.order.saga.client.dto.StockReservationResult;
import com.paulstna.order.saga.client.dto.StockStatus;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Resilience boundary between the saga orchestrator and the downstream services.
 *
 * <p>Forward steps (reserve / authorize / capture / createShipment) are guarded by a
 * circuit breaker: when a dependency is failing or unreachable, the breaker fails fast
 * instead of hanging the checkout, and the decision steps degrade to a deterministic
 * failure result the orchestrator already knows how to compensate for — a downstream
 * outage surfaces as a business failure (with the real cause in the log/message), never
 * as an unhandled exception.
 *
 * <p>Compensation steps (release / confirm / refund) are guarded by retry with
 * exponential backoff: undoing a partial saga must be durable, so a transient blip does
 * not leave stock reserved or a customer charged. After the retries are exhausted the
 * exception propagates and the orchestrator logs it for manual reconciliation.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class SagaClient {

    private final InventoryClient inventoryClient;
    private final PaymentClient paymentClient;
    private final DeliveryClient deliveryClient;

    @CircuitBreaker(name = "inventory", fallbackMethod = "reserveFallback")
    public StockReservationResult reserve(String correlationId, StockReservationRequest request) {
        return inventoryClient.reserve(correlationId, request);
    }

    private StockReservationResult reserveFallback(String correlationId, StockReservationRequest request,
                                                   Throwable t) {
        log.warn("Inventory reserve unavailable for product {} (order {}): {}",
                request.productId(), request.orderId(), t.toString());
        return new StockReservationResult(
                StockStatus.INSUFFICIENT,
                "inventory service unavailable");
    }

    @CircuitBreaker(name = "payment", fallbackMethod = "authorizeFallback")
    public PaymentOperationResult authorize(String correlationId, PaymentAuthorizeRequest request) {
        return paymentClient.authorize(correlationId, request);
    }

    private PaymentOperationResult authorizeFallback(String correlationId, PaymentAuthorizeRequest request,
                                                     Throwable t) {
        log.warn("Payment authorize unavailable for order {}: {}", request.orderId(), t.toString());
        return new PaymentOperationResult(
                PaymentStatus.FAILED,
                null,
                "payment service unavailable");
    }

    // Capture happens after a successful authorization: no fallback on purpose, so a failure
    // propagates and the orchestrator compensates (refund + release) instead of silently
    // continuing to ship an order that was never charged.
    @CircuitBreaker(name = "payment")
    public void capture(String correlationId, PaymentOperationRequest request) {
        paymentClient.capture(correlationId, request);
    }

    @CircuitBreaker(name = "delivery", fallbackMethod = "createShipmentFallback")
    public DeliveryOperationResult createShipment(String correlationId, DeliveryCreateRequest request) {
        return deliveryClient.createShipment(correlationId, request);
    }

    private DeliveryOperationResult createShipmentFallback(String correlationId, DeliveryCreateRequest request,
                                                           Throwable t) {
        log.warn("Delivery createShipment unavailable for order {}: {}", request.orderId(), t.toString());
        return new DeliveryOperationResult(
                DeliveryStatus.FAILED,
                null,
                "delivery service unavailable");
    }

    // compensation steps: retry with backoff, then propagate
    @Retry(name = "compensation")
    public void release(String correlationId, StockReservationRequest request) {
        inventoryClient.release(correlationId, request);
    }

    @Retry(name = "compensation")
    public void confirm(String correlationId, StockReservationRequest request) {
        inventoryClient.confirm(correlationId, request);
    }

    @Retry(name = "compensation")
    public void refund(String correlationId, PaymentOperationRequest request) {
        paymentClient.refund(correlationId, request);
    }
}
