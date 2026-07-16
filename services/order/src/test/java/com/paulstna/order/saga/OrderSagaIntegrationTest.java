package com.paulstna.order.saga;

import com.paulstna.order.order.dto.OrderItemRequestDTO;
import com.paulstna.order.order.dto.OrderResponseDTO;
import com.paulstna.order.order.dto.PlaceOrderRequestDTO;
import com.paulstna.order.order.model.Order;
import com.paulstna.order.order.model.OrderFailureReason;
import com.paulstna.order.order.model.OrderStatus;
import com.paulstna.order.order.repository.OrderRepository;
import com.paulstna.order.saga.client.DeliveryClient;
import com.paulstna.order.saga.client.InventoryClient;
import com.paulstna.order.saga.client.PaymentClient;
import com.paulstna.order.saga.client.dto.*;
import com.paulstna.order.saga.constants.SagaConstants;
import org.apache.kafka.clients.consumer.Consumer;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.kafka.core.DefaultKafkaConsumerFactory;
import org.springframework.kafka.test.utils.KafkaTestUtils;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.kafka.KafkaContainer;
import org.testcontainers.utility.DockerImageName;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

/**
 * End-to-end test of the checkout saga against real infrastructure: a PostgreSQL and a
 * Kafka started as Testcontainers. Only the three downstream services are mocked (they are
 * out of this service's scope); everything else is the real wiring — Flyway runs the actual
 * migration on Postgres, the order is persisted through JPA, the saga goes through the real
 * {@link com.paulstna.order.saga.client.SagaClient} (resilience aspects included), and the
 * outcome event is really serialized and delivered to a Kafka topic.
 *
 * <p>Complements {@link OrderSagaOrchestratorTest} (which asserts the orchestration logic in
 * isolation): here we prove the saga actually persists the right terminal state and emits the
 * right event over the wire, on both the happy and a compensating path.
 */
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.NONE,
        properties = {
                "spring.cloud.config.enabled=false",
                "eureka.client.enabled=false",
                // Producer config normally comes from the config server; set it here so the
                // event is serialized exactly as in production (plain JSON, no type headers).
                "spring.kafka.producer.key-serializer=org.apache.kafka.common.serialization.StringSerializer",
                "spring.kafka.producer.value-serializer=org.springframework.kafka.support.serializer.JacksonJsonSerializer",
                "spring.kafka.producer.properties.spring.json.add.type.headers=false"
        })
@Testcontainers
class OrderSagaIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Container
    @ServiceConnection
    static KafkaContainer kafka =
            new KafkaContainer(DockerImageName.parse("apache/kafka-native:3.8.1"));

    // The caller's identity now arrives from the gateway rather than the payload.
    private static final UUID USER_ID = UUID.randomUUID();

    @Autowired
    private OrderSagaOrchestrator orchestrator;

    @Autowired
    private OrderRepository orderRepository;

    @MockitoBean
    private InventoryClient inventoryClient;

    @MockitoBean
    private PaymentClient paymentClient;

    @MockitoBean
    private DeliveryClient deliveryClient;

    @Test
    void placeOrder_happyPath_persistsConfirmed_andEmitsConfirmedEvent() {
        when(inventoryClient.reserve(anyString(), any(StockReservationRequest.class)))
                .thenReturn(new StockReservationResult(StockStatus.RESERVED, "ok"));
        when(paymentClient.authorize(anyString(), any(PaymentAuthorizeRequest.class)))
                .thenReturn(new PaymentOperationResult(PaymentStatus.AUTHORIZED, "TXN-1", "ok"));
        when(deliveryClient.createShipment(anyString(), any(DeliveryCreateRequest.class)))
                .thenReturn(new DeliveryOperationResult(DeliveryStatus.CREATED, "TRK-1", "ok"));

        OrderResponseDTO result = orchestrator.placeOrder(newRequest(), "corr-happy", USER_ID);

        assertThat(result.getStatus()).isEqualTo(OrderStatus.CONFIRMED);

        // Persisted terminal state in the real database.
        Order persisted = orderRepository.findById(result.getOrderId()).orElseThrow();
        assertThat(persisted.getStatus()).isEqualTo(OrderStatus.CONFIRMED);
        assertThat(persisted.getFailureReason()).isNull();

        // Forward + confirm steps really ran through the SagaClient.
        verify(paymentClient).capture(anyString(), any());
        verify(inventoryClient).confirm(anyString(), any(StockReservationRequest.class));
        verify(paymentClient, never()).refund(anyString(), any());

        // The confirmed event was serialized and delivered to Kafka, keyed by order id.
        ConsumerRecord<String, String> event = awaitRecord(SagaConstants.ORDER_CONFIRMED_TOPIC);
        assertThat(event.key()).isEqualTo(result.getOrderId().toString());
        assertThat(event.value()).contains(result.getOrderId().toString());
    }

    @Test
    void placeOrder_paymentDeclined_persistsFailed_releasesInventory_andEmitsFailedEvent() {
        when(inventoryClient.reserve(anyString(), any(StockReservationRequest.class)))
                .thenReturn(new StockReservationResult(StockStatus.RESERVED, "ok"));
        when(paymentClient.authorize(anyString(), any(PaymentAuthorizeRequest.class)))
                .thenReturn(new PaymentOperationResult(PaymentStatus.FAILED, null, "declined"));

        OrderResponseDTO result = orchestrator.placeOrder(newRequest(), "corr-declined", USER_ID);

        assertThat(result.getStatus()).isEqualTo(OrderStatus.FAILED);

        Order persisted = orderRepository.findById(result.getOrderId()).orElseThrow();
        assertThat(persisted.getStatus()).isEqualTo(OrderStatus.FAILED);
        assertThat(persisted.getFailureReason()).isEqualTo(OrderFailureReason.PAYMENT_FAILED);

        // Compensation ran: the reservation was released; nothing was captured or shipped.
        verify(inventoryClient).release(anyString(), any(StockReservationRequest.class));
        verify(paymentClient, never()).capture(anyString(), any());
        verify(deliveryClient, never()).createShipment(anyString(), any());

        ConsumerRecord<String, String> event = awaitRecord(SagaConstants.ORDER_FAILED_TOPIC);
        assertThat(event.key()).isEqualTo(result.getOrderId().toString());
        assertThat(event.value()).contains(OrderFailureReason.PAYMENT_FAILED.name());
    }

    private PlaceOrderRequestDTO newRequest() {
        return PlaceOrderRequestDTO.builder()
                .currency("USD")
                .recipientName("Paul")
                .street("Av. Amazonas")
                .city("Quito")
                .state("Pichincha")
                .postalCode("170123")
                .country("EC")
                .paymentMethod("CREDIT_CARD")
                .items(List.of(OrderItemRequestDTO.builder()
                        .productId(UUID.randomUUID())
                        .productName("Camiseta")
                        .quantity(2)
                        .unitPrice(new BigDecimal("10.00"))
                        .build()))
                .build();
    }

    private ConsumerRecord<String, String> awaitRecord(String topic) {
        Map<String, Object> props = new HashMap<>();
        props.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, kafka.getBootstrapServers());
        props.put(ConsumerConfig.GROUP_ID_CONFIG, "it-" + UUID.randomUUID());
        props.put(ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest");
        try (Consumer<String, String> consumer = new DefaultKafkaConsumerFactory<>(
                props, new StringDeserializer(), new StringDeserializer()).createConsumer()) {
            consumer.subscribe(List.of(topic));
            return KafkaTestUtils.getSingleRecord(consumer, topic, Duration.ofSeconds(15));
        }
    }
}
