package com.paulstna.order.order.controller;

import com.paulstna.order.order.dto.OrderAccountSummaryDTO;
import com.paulstna.order.order.dto.OrderResponseDTO;
import com.paulstna.order.order.dto.PageResponseDTO;
import com.paulstna.order.order.dto.PlaceOrderRequestDTO;
import com.paulstna.order.order.dto.PurchaseVerificationDTO;
import com.paulstna.order.order.dto.UpdateOrderStatusRequestDTO;
import com.paulstna.order.order.model.OrderStatus;
import com.paulstna.order.order.service.IOrderService;
import com.paulstna.order.saga.OrderSagaOrchestrator;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;

@RestController
@RequestMapping(path = "/api/{version}/orders", version = "v1")
@RequiredArgsConstructor
public class OrderController {

    private final IOrderService orderService;
    private final OrderSagaOrchestrator orchestrator;

    @PostMapping
    public ResponseEntity<OrderResponseDTO> placeOrder(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestBody @Valid PlaceOrderRequestDTO request) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(orchestrator.placeOrder(request, correlationId));
    }

    // Admin back-office: browse every order, filterable by status, user and date range.
    @GetMapping
    public ResponseEntity<PageResponseDTO<OrderResponseDTO>> getAllOrders(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) UUID userId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        return ResponseEntity.ok(orderService.getAllOrders(
                status, userId, toStartOfDay(from), toStartOfNextDay(to), page, size, sort));
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<OrderResponseDTO> getOrderById(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @PathVariable UUID orderId) {
        return ResponseEntity.ok(orderService.getOrderById(orderId, correlationId));
    }

    // Internal (service-to-service): the review service asks whether a user has a
    // confirmed purchase of a product to decide the verified-purchase badge.
    @GetMapping("/purchases/exists")
    public ResponseEntity<PurchaseVerificationDTO> verifyPurchase(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestParam UUID userId,
            @RequestParam UUID productId) {
        return ResponseEntity.ok(
                new PurchaseVerificationDTO(orderService.hasConfirmedPurchase(userId, productId)));
    }

    // Order history: paginated and optionally filtered by status and date range
    // ([from, to] inclusive, whole days in UTC). Sort by createdAt (default) or totalAmount.
    @GetMapping("/user/{userId}")
    public ResponseEntity<PageResponseDTO<OrderResponseDTO>> getOrderHistory(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @PathVariable UUID userId,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String sort) {
        return ResponseEntity.ok(orderService.getOrderHistory(
                userId, status, toStartOfDay(from), toStartOfNextDay(to), page, size, sort, correlationId));
    }

    @GetMapping("/user/{userId}/summary")
    public ResponseEntity<OrderAccountSummaryDTO> getAccountSummary(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @PathVariable UUID userId) {
        return ResponseEntity.ok(orderService.getAccountSummary(userId));
    }

    @PostMapping("/{orderId}/cancel")
    public ResponseEntity<OrderResponseDTO> cancelOrder(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @PathVariable UUID orderId) {
        return ResponseEntity.ok(orderService.cancelOrder(orderId));
    }

    private static Instant toStartOfDay(LocalDate date) {
        return date != null ? date.atStartOfDay(ZoneOffset.UTC).toInstant() : null;
    }

    // Exclusive upper bound: includes every order placed during the whole 'date' day.
    private static Instant toStartOfNextDay(LocalDate date) {
        return date != null ? date.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant() : null;
    }

    // Used for testing purposes only.
    @PatchMapping("/{orderId}/status")
    public ResponseEntity<OrderResponseDTO> updateStatus(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @PathVariable UUID orderId,
            @RequestBody @Valid UpdateOrderStatusRequestDTO request) {
        return ResponseEntity.ok(orderService.updateOrderStatus(
                orderId, request.getStatus(), request.getFailureReason()));
    }
}