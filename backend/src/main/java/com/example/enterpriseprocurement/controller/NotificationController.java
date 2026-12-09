package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.common.response.PagedResponse;
import com.example.enterpriseprocurement.dto.response.NotificationResponse;
import com.example.enterpriseprocurement.entity.Notification;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.service.CurrentUserService;
import com.example.enterpriseprocurement.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@Tag(name = "Notifications", description = "User notification management")
public class NotificationController {

    private final NotificationService notificationService;
    private final CurrentUserService currentUserService;

    public NotificationController(NotificationService notificationService, CurrentUserService currentUserService) {
        this.notificationService = notificationService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/my")
    @Operation(summary = "Get my notifications (paginated)")
    public ResponseEntity<ApiResponse<PagedResponse<NotificationResponse>>> getMyNotifications(
        @RequestParam(defaultValue = "false") Boolean unreadOnly,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        User actor = currentUserService.currentUser();
        Page<Notification> notifications =
            notificationService.getMyNotifications(actor.getUserId(), unreadOnly, page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(notifications.map(this::toResponse))));
    }

    @PatchMapping("/{id}/read")
    @Operation(summary = "Mark a single notification as read")
    public ResponseEntity<ApiResponse<Void>> markRead(@PathVariable Long id) {
        User actor = currentUserService.currentUser();
        notificationService.markRead(id, actor.getUserId());
        return ResponseEntity.ok(ApiResponse.noContent("Notification marked as read."));
    }

    @PatchMapping("/read-all")
    @Operation(summary = "Mark all notifications as read")
    public ResponseEntity<ApiResponse<Map<String, Integer>>> markAllRead() {
        User actor = currentUserService.currentUser();
        int count = notificationService.markAllRead(actor.getUserId());
        return ResponseEntity.ok(ApiResponse.ok("All notifications marked as read.",
            Map.of("markedRead", count)));
    }

    @GetMapping("/unread-count")
    @Operation(summary = "Get the count of unread notifications")
    public ResponseEntity<ApiResponse<Map<String, Long>>> unreadCount() {
        User actor = currentUserService.currentUser();
        long count = notificationService.countUnread(actor.getUserId());
        return ResponseEntity.ok(ApiResponse.ok(Map.of("unreadCount", count)));
    }

    // ── Mapping ───────────────────────────────────────────────────────────────

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(
            n.getNotificationId(), n.getMessage(), n.getEntityName(),
            n.getEntityId(), n.getIsRead(), n.getCreatedAt());
    }
}
