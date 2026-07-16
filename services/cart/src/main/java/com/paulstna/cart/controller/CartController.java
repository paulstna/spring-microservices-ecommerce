package com.paulstna.cart.controller;

import com.paulstna.cart.dto.CartItemRequestDTO;
import com.paulstna.cart.dto.CartResponseDTO;
import com.paulstna.cart.dto.UpdateQuantityRequestDTO;
import com.paulstna.cart.service.ICartService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * A cart belongs to exactly one shopper, so these paths address "my cart" and carry no user
 * id: the owner is the authenticated caller, taken from the header the gateway derives from
 * the JWT. The routes used to be /carts/{userId}, which let any authenticated user read or
 * empty someone else's cart just by changing the URL. There is now no id to tamper with.
 */
@RestController
@RequestMapping(path = "/api/{version}/carts", version = "v1")
@RequiredArgsConstructor
public class CartController {

    private final ICartService cartService;

    @GetMapping("/me")
    public ResponseEntity<CartResponseDTO> getCart(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId) {
        return ResponseEntity.ok(cartService.getCart(userId));
    }

    @PostMapping("/me/items")
    public ResponseEntity<CartResponseDTO> addItem(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId,
            @RequestBody @Valid CartItemRequestDTO request) {
        return ResponseEntity.ok(cartService.addItem(userId, request));
    }

    @PutMapping("/me/items/{productId}")
    public ResponseEntity<CartResponseDTO> updateQuantity(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId,
            @PathVariable UUID productId,
            @RequestBody @Valid UpdateQuantityRequestDTO request) {
        return ResponseEntity.ok(cartService.updateItemQuantity(userId, productId, request.getQuantity()));
    }

    @DeleteMapping("/me/items/{productId}")
    public ResponseEntity<CartResponseDTO> removeItem(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId,
            @PathVariable UUID productId) {
        return ResponseEntity.ok(cartService.removeItem(userId, productId));
    }

    @DeleteMapping("/me")
    public ResponseEntity<Void> clearCart(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId) {
        cartService.clearCart(userId);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
