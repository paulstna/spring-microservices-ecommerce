package com.paulstna.order.saga.client;

import com.paulstna.order.saga.client.dto.PaymentOperationRequest;
import com.paulstna.order.saga.client.dto.StockReservationRequest;
import com.paulstna.order.saga.client.dto.StockReservationResult;
import com.paulstna.order.saga.client.dto.StockStatus;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Proves the resilience4j annotations on {@link SagaClient} are actually wired (aspects
 * active), not just present on the classpath: a failing forward call degrades to the
 * deterministic fallback, and a failing compensation call is retried before it gives up.
 */
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.NONE,
        properties = {
                "spring.cloud.config.enabled=false",
                "eureka.client.enabled=false",
                "spring.flyway.enabled=false",
                "spring.datasource.url=jdbc:h2:mem:ordertest;DB_CLOSE_DELAY=-1",
                "spring.jpa.hibernate.ddl-auto=create-drop",
                // No Kafka broker in this test: fail the admin's topic setup fast instead of
                // blocking on the default 30s operation timeout.
                "spring.kafka.admin.properties.default.api.timeout.ms=1000",
                "spring.kafka.admin.properties.request.timeout.ms=1000",
                // Fast, deterministic retry for the compensation instance.
                "resilience4j.retry.instances.compensation.max-attempts=3",
                "resilience4j.retry.instances.compensation.wait-duration=1ms",
                "resilience4j.retry.instances.compensation.enable-exponential-backoff=false"
        })
class SagaClientResilienceTest {

    @Autowired
    private SagaClient sagaClient;

    @MockitoBean
    private InventoryClient inventoryClient;

    @MockitoBean
    private PaymentClient paymentClient;

    @MockitoBean
    private DeliveryClient deliveryClient;

    @Test
    void reserve_degradesToDeterministicFallback_whenInventoryCallFails() {
        when(inventoryClient.reserve(anyString(), any(StockReservationRequest.class)))
                .thenThrow(new RuntimeException("inventory down"));

        StockReservationResult result = sagaClient.reserve("corr-1",
                new StockReservationRequest(UUID.randomUUID(), 1, UUID.randomUUID()));

        // The circuit-breaker fallback turned the outage into a failure result the saga
        // knows how to compensate for, instead of letting the exception escape.
        assertThat(result.status()).isEqualTo(StockStatus.INSUFFICIENT);
    }

    @Test
    void refund_isRetried_thenPropagates_whenPaymentCallKeepsFailing() {
        doThrow(new RuntimeException("payment down"))
                .when(paymentClient).refund(anyString(), any(PaymentOperationRequest.class));

        assertThatThrownBy(() ->
                sagaClient.refund("corr-1", new PaymentOperationRequest(UUID.randomUUID())))
                .isInstanceOf(RuntimeException.class);

        // max-attempts = 3: the compensation was retried, not attempted just once.
        verify(paymentClient, times(3)).refund(anyString(), any(PaymentOperationRequest.class));
    }
}
