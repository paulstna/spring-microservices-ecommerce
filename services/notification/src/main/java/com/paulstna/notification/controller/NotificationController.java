package com.paulstna.notification.controller;

import com.paulstna.notification.dto.NotificationResponseDTO;
import com.paulstna.notification.service.INotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping(path = "/api/{version}/notifications", version = "v1")
@RequiredArgsConstructor
public class NotificationController {

    private final INotificationService notificationService;

    // "My notifications": the owner is the authenticated caller, taken from the header the
    // gateway derives from the JWT. This used to be /user/{userId}, which let any
    // authenticated user read someone else's notifications by editing the URL.
    @GetMapping("/me")
    public ResponseEntity<List<NotificationResponseDTO>> getMine(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId) {
        return ResponseEntity.ok(notificationService.getByUserId(userId));
    }

    // A notification has an identity of its own, so its id cannot be dropped from the path
    // the way /me replaced /user/{userId}. Ownership is enforced in the lookup instead, and
    // someone else's notification answers 404 rather than 403 so ids cannot be probed.
    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<NotificationResponseDTO> markAsRead(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId,
            @PathVariable UUID notificationId) {
        return ResponseEntity.ok(notificationService.markAsRead(notificationId, userId));
    }
}