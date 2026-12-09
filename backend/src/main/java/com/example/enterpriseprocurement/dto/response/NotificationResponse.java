package com.example.enterpriseprocurement.dto.response;

import java.time.LocalDateTime;

public record NotificationResponse(
    Long notificationId,
    String message,
    String entityName,
    Long entityId,
    Boolean isRead,
    LocalDateTime createdAt
) {}
