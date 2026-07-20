package com.paulstna.order.order.service;

import com.paulstna.order.common.exception.ResourceNotFoundException;
import com.paulstna.order.order.constants.MessageConstants;
import com.paulstna.order.order.dto.AdminOrderStatsDTO;
import com.paulstna.order.order.dto.OrderAccountSummaryDTO;
import com.paulstna.order.order.dto.OrderResponseDTO;
import com.paulstna.order.order.dto.PageResponseDTO;
import com.paulstna.order.order.dto.PlaceOrderRequestDTO;
import com.paulstna.order.order.dto.ShipmentInfoDTO;
import com.paulstna.order.order.mapper.OrderMapper;
import com.paulstna.order.order.model.Order;
import com.paulstna.order.order.model.OrderFailureReason;
import com.paulstna.order.order.model.OrderStatus;
import com.paulstna.order.order.repository.OrderRepository;
import com.paulstna.order.order.repository.OrderStatusAggregate;
import com.paulstna.order.order.repository.TopProductAggregate;
import com.paulstna.order.saga.client.DeliveryClient;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderServiceImpl implements IOrderService {

    private static final int MAX_PAGE_SIZE = 50;
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("createdAt", "totalAmount");
    private static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "createdAt");

    private final OrderRepository orderRepository;
    private final DeliveryClient deliveryClient;

    @Transactional
    @Override
    public OrderResponseDTO placeOrder(PlaceOrderRequestDTO request, UUID userId) {
        Order order = OrderMapper.toEntity(request, userId);
        order.setStatus(OrderStatus.CREATED);
        return OrderMapper.toOrderResponse(orderRepository.save(order));
    }

    @Transactional
    @Override
    public OrderResponseDTO getOrderById(UUID orderId, UUID userId, String correlationId) {
        Order order = getOwnedOrderOrThrow(orderId, userId);
        OrderResponseDTO response = OrderMapper.toOrderResponse(order);
        response.setShipmentInfo(fetchShipmentInfo(orderId, correlationId));
        return response;
    }

    @Override
    public PageResponseDTO<OrderResponseDTO> getOrderHistory(UUID userId, OrderStatus status,
                                                             Instant from, Instant to,
                                                             int page, int size, String sort,
                                                             String correlationId) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampSize(size), parseSort(sort));
        Page<Order> orders = orderRepository.findUserHistory(userId, status, from, to, pageable);
        return PageResponseDTO.from(orders, order -> {
            OrderResponseDTO response = OrderMapper.toOrderResponse(order);
            response.setShipmentInfo(fetchShipmentInfo(order.getId(), correlationId));
            return response;
        });
    }

    /**
     * Admin view of any order, shipment included. No ownership check: the
     * gateway only routes this to callers with the ADMIN role.
     */
    @Transactional
    @Override
    public OrderResponseDTO getOrderByIdAdmin(UUID orderId, String correlationId) {
        Order order = getOrderByIdOrThrow(orderId);
        OrderResponseDTO response = OrderMapper.toOrderResponse(order);
        response.setShipmentInfo(fetchShipmentInfo(orderId, correlationId));
        return response;
    }

    @Override
    public AdminOrderStatsDTO getAdminStats() {
        Map<OrderStatus, Long> ordersByStatus = new EnumMap<>(OrderStatus.class);
        for (OrderStatus status : OrderStatus.values()) {
            ordersByStatus.put(status, 0L);
        }

        long totalOrders = 0;
        BigDecimal totalRevenue = BigDecimal.ZERO;
        for (OrderStatusAggregate row : orderRepository.summarizeAll()) {
            ordersByStatus.put(row.getStatus(), row.getCount());
            totalOrders += row.getCount();
            if (row.getStatus() == OrderStatus.CONFIRMED && row.getTotal() != null) {
                totalRevenue = row.getTotal();
            }
        }

        List<AdminOrderStatsDTO.TopProductDTO> topProducts = orderRepository
                .findTopProducts(PageRequest.of(0, 5)).stream()
                .map(p -> new AdminOrderStatsDTO.TopProductDTO(
                        p.getProductId(), p.getProductName(), p.getUnitsSold(), p.getRevenue()))
                .toList();

        return new AdminOrderStatsDTO(totalOrders, totalRevenue, ordersByStatus, topProducts);
    }

    @Override
    public PageResponseDTO<OrderResponseDTO> getAllOrders(OrderStatus status, UUID userId,
                                                          Instant from, Instant to,
                                                          int page, int size, String sort) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampSize(size), parseSort(sort));
        Page<Order> orders = orderRepository.findOrders(status, userId, from, to, pageable);
        // No shipment enrichment here: an admin list can span many orders and each
        // enrichment is a Feign call. The order detail endpoint carries the tracking.
        return PageResponseDTO.from(orders, OrderMapper::toOrderResponse);
    }

    @Override
    public OrderAccountSummaryDTO getAccountSummary(UUID userId) {
        Map<OrderStatus, Long> ordersByStatus = new EnumMap<>(OrderStatus.class);
        for (OrderStatus status : OrderStatus.values()) {
            ordersByStatus.put(status, 0L);
        }

        long totalOrders = 0;
        BigDecimal totalSpent = BigDecimal.ZERO;
        for (OrderStatusAggregate row : orderRepository.summarizeByUser(userId)) {
            ordersByStatus.put(row.getStatus(), row.getCount());
            totalOrders += row.getCount();
            // Only a confirmed order represents money actually charged to the user.
            if (row.getStatus() == OrderStatus.CONFIRMED && row.getTotal() != null) {
                totalSpent = row.getTotal();
            }
        }

        return new OrderAccountSummaryDTO(
                totalOrders, totalSpent, orderRepository.findLastOrderAt(userId), ordersByStatus);
    }

    private int clampSize(int size) {
        return Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
    }

    private Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return DEFAULT_SORT;
        }
        String[] parts = sort.split(",");
        String field = parts[0].trim();
        if (!ALLOWED_SORT_FIELDS.contains(field)) {
            return DEFAULT_SORT;
        }
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1].trim())
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        return Sort.by(direction, field);
    }

    private ShipmentInfoDTO fetchShipmentInfo(UUID orderId, String correlationId) {
        try {
            return deliveryClient.getShipmentInfoOrderId(correlationId, orderId);
        } catch (FeignException.NotFound ex) {
            log.debug("No shipment found for order {}", orderId);
            return null;
        } catch (Exception ex) {
            log.error("Error fetching shipment info for order {}", orderId, ex);
            return null;
        }
    }

    @Transactional
    @Override
    public OrderResponseDTO cancelOrder(UUID orderId, UUID userId) {
        Order order = getOwnedOrderOrThrow(orderId, userId);
        if (order.getStatus() == OrderStatus.CANCELLED) {
            return OrderMapper.toOrderResponse(order);
        }
        if (order.getStatus() != OrderStatus.CREATED) {
            throw new IllegalStateException(MessageConstants.CANNOT_CANCEL + order.getStatus());
        }
        order.setStatus(OrderStatus.CANCELLED);
        return OrderMapper.toOrderResponse(orderRepository.save(order));
    }

    @Transactional
    @Override
    public OrderResponseDTO updateOrderStatus(UUID orderId, OrderStatus newStatus,
                                              OrderFailureReason failureReason) {
        Order order = getOrderByIdOrThrow(orderId);

        if (!isValidTransition(order.getStatus(), newStatus)) {
            throw new IllegalStateException(
                    MessageConstants.INVALID_TRANSITION + order.getStatus() + " -> " + newStatus);
        }

        order.setStatus(newStatus);
        if (newStatus == OrderStatus.FAILED) {
            order.setFailureReason(failureReason);
        }
        return OrderMapper.toOrderResponse(orderRepository.save(order));
    }

    @Override
    public boolean hasConfirmedPurchase(UUID userId, UUID productId) {
        return orderRepository.existsConfirmedPurchase(userId, productId);
    }

    private boolean isValidTransition(OrderStatus from, OrderStatus to) {
        return switch (from) {
            case CREATED -> to == OrderStatus.INVENTORY_RESERVED
                    || to == OrderStatus.FAILED
                    || to == OrderStatus.CANCELLED;
            case INVENTORY_RESERVED -> to == OrderStatus.PAYMENT_CHARGED
                    || to == OrderStatus.FAILED;
            case PAYMENT_CHARGED -> to == OrderStatus.CONFIRMED
                    || to == OrderStatus.FAILED;
            case CONFIRMED, FAILED, CANCELLED -> false;
        };
    }

    private Order getOrderByIdOrThrow(UUID orderId) {
        return orderRepository.findById(orderId).orElseThrow(
                () -> new ResourceNotFoundException(MessageConstants.ORDER_NOT_FOUND + orderId));
    }

    /**
     * Loads an order that must belong to {@code userId}.
     *
     * <p>An order carries its own id, so unlike the cart or the history there is no user id to
     * remove from the route: ownership has to be checked explicitly, or any authenticated
     * caller could read and cancel other people's orders by guessing an id.
     *
     * <p>Someone else's order is reported as not found rather than forbidden on purpose:
     * telling an attacker "this exists, but it is not yours" confirms which order ids are real.
     */
    private Order getOwnedOrderOrThrow(UUID orderId, UUID userId) {
        Order order = getOrderByIdOrThrow(orderId);
        if (!order.getUserId().equals(userId)) {
            throw new ResourceNotFoundException(MessageConstants.ORDER_NOT_FOUND + orderId);
        }
        return order;
    }
}