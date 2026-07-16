package com.paulstna.order.order.service;

import com.paulstna.order.common.exception.ResourceNotFoundException;
import com.paulstna.order.order.dto.OrderAccountSummaryDTO;
import com.paulstna.order.order.dto.OrderItemRequestDTO;
import com.paulstna.order.order.dto.OrderResponseDTO;
import com.paulstna.order.order.dto.PageResponseDTO;
import com.paulstna.order.order.dto.PlaceOrderRequestDTO;
import com.paulstna.order.order.dto.ShipmentInfoDTO;
import com.paulstna.order.order.model.Order;
import com.paulstna.order.order.model.OrderFailureReason;
import com.paulstna.order.order.model.OrderItem;
import com.paulstna.order.order.model.OrderStatus;
import com.paulstna.order.order.repository.OrderRepository;
import com.paulstna.order.order.repository.OrderStatusAggregate;
import com.paulstna.order.saga.client.DeliveryClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceImplTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private DeliveryClient deliveryClient;

    @InjectMocks
    private OrderServiceImpl orderService;

    private static final String CORRELATION_ID = "corr-1";

    private UUID orderId;
    private UUID userId;

    @BeforeEach
    void setUp() {
        orderId = UUID.randomUUID();
        userId = UUID.randomUUID();
    }

    private PlaceOrderRequestDTO buildRequest() {
        OrderItemRequestDTO item1 = OrderItemRequestDTO.builder()
                .productId(UUID.randomUUID())
                .productName("Camiseta Nike")
                .quantity(2)
                .unitPrice(new BigDecimal("10.00"))
                .build();
        OrderItemRequestDTO item2 = OrderItemRequestDTO.builder()
                .productId(UUID.randomUUID())
                .productName("Gorra")
                .quantity(3)
                .unitPrice(new BigDecimal("5.50"))
                .build();

        return PlaceOrderRequestDTO.builder()
                .currency("USD")
                .recipientName("Paul Santana")
                .street("Av. Amazonas 123")
                .city("Quito")
                .state("Pichincha")
                .postalCode("170123")
                .country("EC")
                .items(List.of(item1, item2))
                .build();
    }

    private Order buildOrder(OrderStatus status) {
        Order order = new Order();
        order.setId(orderId);
        order.setUserId(userId);
        order.setStatus(status);
        order.setTotalAmount(new BigDecimal("36.50"));
        order.setCurrency("USD");
        order.setRecipientName("Paul Santana");
        order.setStreet("Av. Amazonas 123");
        order.setCity("Quito");
        order.setPostalCode("170123");
        order.setCountry("EC");

        OrderItem item = new OrderItem();
        item.setId(UUID.randomUUID());
        item.setOrder(order);
        item.setProductId(UUID.randomUUID());
        item.setProductName("Camiseta Nike");
        item.setQuantity(2);
        item.setUnitPrice(new BigDecimal("10.00"));
        item.setSubtotal(new BigDecimal("20.00"));
        order.setItems(new ArrayList<>(List.of(item)));
        return order;
    }

    @Test
    void placeOrder_createsOrderWithCreatedStatusAndComputedTotal() {
        PlaceOrderRequestDTO request = buildRequest();
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderResponseDTO result = orderService.placeOrder(request, userId);

        assertThat(result.getStatus()).isEqualTo(OrderStatus.CREATED);
        assertThat(result.getTotalAmount()).isEqualByComparingTo("36.50"); // 2*10 + 3*5.50
        assertThat(result.getItems()).hasSize(2);
        verify(orderRepository).save(any(Order.class));
    }

    @Test
    void getOrderById_returnsOrderWithShipmentInfo() {
        ShipmentInfoDTO shipment = new ShipmentInfoDTO("CREATED", "TRK-1", "2026-07-18T00:00:00Z");
        when(orderRepository.findById(orderId)).thenReturn(Optional.of(buildOrder(OrderStatus.CONFIRMED)));
        when(deliveryClient.getShipmentInfoOrderId(CORRELATION_ID, orderId)).thenReturn(shipment);

        OrderResponseDTO result = orderService.getOrderById(orderId, userId, CORRELATION_ID);

        assertThat(result.getOrderId()).isEqualTo(orderId);
        assertThat(result.getStatus()).isEqualTo(OrderStatus.CONFIRMED);
        assertThat(result.getItems()).hasSize(1);
        assertThat(result.getShipmentInfo()).isEqualTo(shipment);
    }

    @Test
    void getOrderById_returnsNullShipmentInfo_whenDeliveryFails() {
        when(orderRepository.findById(orderId)).thenReturn(Optional.of(buildOrder(OrderStatus.CREATED)));
        when(deliveryClient.getShipmentInfoOrderId(CORRELATION_ID, orderId))
                .thenThrow(new RuntimeException("delivery unavailable"));

        OrderResponseDTO result = orderService.getOrderById(orderId, userId, CORRELATION_ID);

        assertThat(result.getOrderId()).isEqualTo(orderId);
        assertThat(result.getShipmentInfo()).isNull();
    }

    @Test
    void getOrderById_throwsResourceNotFound_whenMissing() {
        when(orderRepository.findById(orderId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> orderService.getOrderById(orderId, userId, CORRELATION_ID))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // An order id is its own handle, so ownership cannot be enforced by leaving the user out
    // of the route the way the cart and the history do: it has to be checked here.
    @Test
    void getOrderById_reportsNotFound_whenTheOrderBelongsToSomeoneElse() {
        when(orderRepository.findById(orderId)).thenReturn(Optional.of(buildOrder(OrderStatus.CONFIRMED)));

        assertThatThrownBy(() -> orderService.getOrderById(orderId, UUID.randomUUID(), CORRELATION_ID))
                .isInstanceOf(ResourceNotFoundException.class);

        // Not "forbidden": telling the caller it exists but is not theirs would confirm which
        // order ids are real. It must also not leak the order through the delivery lookup.
        verifyNoInteractions(deliveryClient);
    }

    @Test
    void getOrderHistory_returnsPagedOrdersWithShipmentInfo() {
        ShipmentInfoDTO shipment = new ShipmentInfoDTO("SHIPPED", "TRK-2", "2026-07-18T00:00:00Z");
        when(orderRepository.findUserHistory(eq(userId), isNull(), isNull(), isNull(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(
                        buildOrder(OrderStatus.CREATED), buildOrder(OrderStatus.CONFIRMED))));
        when(deliveryClient.getShipmentInfoOrderId(CORRELATION_ID, orderId)).thenReturn(shipment);

        PageResponseDTO<OrderResponseDTO> result =
                orderService.getOrderHistory(userId, null, null, null, 0, 10, null, CORRELATION_ID);

        assertThat(result.content()).hasSize(2);
        assertThat(result.totalElements()).isEqualTo(2);
        assertThat(result.content()).allSatisfy(order ->
                assertThat(order.getShipmentInfo()).isEqualTo(shipment));
    }

    @Test
    void getOrderHistory_passesStatusAndDateFiltersToRepository() {
        Instant from = Instant.parse("2026-01-01T00:00:00Z");
        Instant to = Instant.parse("2026-07-15T00:00:00Z");
        when(orderRepository.findUserHistory(eq(userId), eq(OrderStatus.CONFIRMED), eq(from), eq(to),
                any(Pageable.class))).thenReturn(new PageImpl<>(List.of(buildOrder(OrderStatus.CONFIRMED))));
        when(deliveryClient.getShipmentInfoOrderId(CORRELATION_ID, orderId)).thenReturn(null);

        PageResponseDTO<OrderResponseDTO> result = orderService.getOrderHistory(
                userId, OrderStatus.CONFIRMED, from, to, 0, 10, "totalAmount,asc", CORRELATION_ID);

        assertThat(result.content()).hasSize(1);
        verify(orderRepository).findUserHistory(eq(userId), eq(OrderStatus.CONFIRMED), eq(from), eq(to),
                any(Pageable.class));
    }

    @Test
    void getOrderHistory_returnsNullShipmentInfo_whenDeliveryFails() {
        when(orderRepository.findUserHistory(eq(userId), isNull(), isNull(), isNull(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(buildOrder(OrderStatus.CREATED))));
        when(deliveryClient.getShipmentInfoOrderId(CORRELATION_ID, orderId))
                .thenThrow(new RuntimeException("delivery unavailable"));

        PageResponseDTO<OrderResponseDTO> result =
                orderService.getOrderHistory(userId, null, null, null, 0, 10, null, CORRELATION_ID);

        assertThat(result.content()).hasSize(1);
        assertThat(result.content().getFirst().getShipmentInfo()).isNull();
    }

    @Test
    void getAllOrders_appliesFiltersAndDoesNotEnrichPerRow() {
        when(orderRepository.findOrders(eq(OrderStatus.CONFIRMED), eq(userId), isNull(), isNull(),
                any(Pageable.class))).thenReturn(new PageImpl<>(List.of(buildOrder(OrderStatus.CONFIRMED))));

        PageResponseDTO<OrderResponseDTO> result =
                orderService.getAllOrders(OrderStatus.CONFIRMED, userId, null, null, 0, 20, null);

        assertThat(result.content()).hasSize(1);
        assertThat(result.content().getFirst().getShipmentInfo()).isNull();
        // The admin list must never fan out to delivery: one Feign call per row would not scale.
        verifyNoInteractions(deliveryClient);
    }

    @Test
    void getAccountSummary_aggregatesTotalsAndFillsMissingStatuses() {
        // Build the projection mocks first: nesting when() inside the argument of
        // another when().thenReturn() trips Mockito's UnfinishedStubbing.
        OrderStatusAggregate confirmed = aggregate(OrderStatus.CONFIRMED, 2L, new BigDecimal("100.00"));
        OrderStatusAggregate cancelled = aggregate(OrderStatus.CANCELLED, 1L, new BigDecimal("30.00"));
        when(orderRepository.summarizeByUser(userId)).thenReturn(List.of(confirmed, cancelled));
        Instant last = Instant.parse("2026-07-14T00:00:00Z");
        when(orderRepository.findLastOrderAt(userId)).thenReturn(last);

        OrderAccountSummaryDTO summary = orderService.getAccountSummary(userId);

        assertThat(summary.totalOrders()).isEqualTo(3);
        assertThat(summary.totalSpent()).isEqualByComparingTo("100.00"); // solo CONFIRMED cuenta como gastado
        assertThat(summary.lastOrderAt()).isEqualTo(last);
        assertThat(summary.ordersByStatus())
                .containsEntry(OrderStatus.CONFIRMED, 2L)
                .containsEntry(OrderStatus.CANCELLED, 1L)
                .containsEntry(OrderStatus.CREATED, 0L)
                .containsEntry(OrderStatus.FAILED, 0L);
    }

    private OrderStatusAggregate aggregate(OrderStatus status, long count, BigDecimal total) {
        OrderStatusAggregate row = mock(OrderStatusAggregate.class);
        when(row.getStatus()).thenReturn(status);
        when(row.getCount()).thenReturn(count);
        lenient().when(row.getTotal()).thenReturn(total); // only read for CONFIRMED rows
        return row;
    }

    @Test
    void cancelOrder_cancelsCorrectly_whenCreated() {
        Order order = buildOrder(OrderStatus.CREATED);
        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderResponseDTO result = orderService.cancelOrder(orderId, userId);

        assertThat(result.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        verify(orderRepository).save(order);
    }

    @Test
    void cancelOrder_isIdempotent_whenAlreadyCancelled() {
        when(orderRepository.findById(orderId)).thenReturn(Optional.of(buildOrder(OrderStatus.CANCELLED)));

        OrderResponseDTO result = orderService.cancelOrder(orderId, userId);

        assertThat(result.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        verify(orderRepository, never()).save(any());
    }

    @Test
    void cancelOrder_throwsIllegalState_whenAlreadyConfirmed() {
        when(orderRepository.findById(orderId)).thenReturn(Optional.of(buildOrder(OrderStatus.CONFIRMED)));

        assertThatThrownBy(() -> orderService.cancelOrder(orderId, userId))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Cannot cancel");
        verify(orderRepository, never()).save(any());
    }

    @Test
    void cancelOrder_throwsResourceNotFound_whenMissing() {
        when(orderRepository.findById(orderId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> orderService.cancelOrder(orderId, userId))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void cancelOrder_reportsNotFound_andCancelsNothing_whenTheOrderBelongsToSomeoneElse() {
        when(orderRepository.findById(orderId)).thenReturn(Optional.of(buildOrder(OrderStatus.CREATED)));

        assertThatThrownBy(() -> orderService.cancelOrder(orderId, UUID.randomUUID()))
                .isInstanceOf(ResourceNotFoundException.class);

        verify(orderRepository, never()).save(any());
    }

    @Test
    void updateOrderStatus_transitionsCorrectly_fromCreatedToInventoryReserved() {
        Order order = buildOrder(OrderStatus.CREATED);
        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderResponseDTO result = orderService.updateOrderStatus(
                orderId, OrderStatus.INVENTORY_RESERVED, null);

        assertThat(result.getStatus()).isEqualTo(OrderStatus.INVENTORY_RESERVED);
        verify(orderRepository).save(order);
    }

    @Test
    void updateOrderStatus_setsFailureReason_whenFailed() {
        Order order = buildOrder(OrderStatus.INVENTORY_RESERVED);
        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderResponseDTO result = orderService.updateOrderStatus(
                orderId, OrderStatus.FAILED, OrderFailureReason.PAYMENT_FAILED);

        assertThat(result.getStatus()).isEqualTo(OrderStatus.FAILED);
        assertThat(result.getFailureReason()).isEqualTo(OrderFailureReason.PAYMENT_FAILED);
    }

    @Test
    void updateOrderStatus_throwsIllegalState_onInvalidTransition() {
        when(orderRepository.findById(orderId)).thenReturn(Optional.of(buildOrder(OrderStatus.CREATED)));

        // CREATED -> CONFIRMED is not a valid transition (intermediate steps are required).
        assertThatThrownBy(() -> orderService.updateOrderStatus(orderId, OrderStatus.CONFIRMED, null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Invalid status transition");
        verify(orderRepository, never()).save(any());
    }

    @Test
    void updateOrderStatus_throwsResourceNotFound_whenMissing() {
        when(orderRepository.findById(orderId)).thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                orderService.updateOrderStatus(orderId, OrderStatus.INVENTORY_RESERVED, null))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}