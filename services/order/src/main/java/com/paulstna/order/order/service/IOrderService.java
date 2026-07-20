package com.paulstna.order.order.service;

import com.paulstna.order.order.dto.AdminOrderStatsDTO;
import com.paulstna.order.order.dto.OrderAccountSummaryDTO;
import com.paulstna.order.order.dto.OrderResponseDTO;
import com.paulstna.order.order.dto.PageResponseDTO;
import com.paulstna.order.order.dto.PlaceOrderRequestDTO;
import com.paulstna.order.order.model.OrderFailureReason;
import com.paulstna.order.order.model.OrderStatus;

import java.time.Instant;
import java.util.UUID;

public interface IOrderService {

    OrderResponseDTO placeOrder(PlaceOrderRequestDTO request, UUID userId);

    OrderResponseDTO getOrderById(UUID orderId, UUID userId, String correlationId);

    OrderResponseDTO getOrderByIdAdmin(UUID orderId, String correlationId);

    AdminOrderStatsDTO getAdminStats();

    PageResponseDTO<OrderResponseDTO> getOrderHistory(UUID userId, OrderStatus status,
                                                      Instant from, Instant to,
                                                      int page, int size, String sort,
                                                      String correlationId);

    OrderAccountSummaryDTO getAccountSummary(UUID userId);

    PageResponseDTO<OrderResponseDTO> getAllOrders(OrderStatus status, UUID userId,
                                                   Instant from, Instant to,
                                                   int page, int size, String sort);

    OrderResponseDTO cancelOrder(UUID orderId, UUID userId);

    OrderResponseDTO updateOrderStatus(UUID orderId, OrderStatus newStatus,
                                       OrderFailureReason failureReason);

    boolean hasConfirmedPurchase(UUID userId, UUID productId);
}