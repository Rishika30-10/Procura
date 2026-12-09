package com.example.enterpriseprocurement.exception;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Maps assistant-specific failures to JSON responses carrying a stable error code
 * (NOT_CONFIGURED, INVALID_KEY, MODEL_NOT_FOUND, RATE_LIMITED, PROVIDER_ERROR)
 * instead of one generic 503. Ordered first so these types are matched before the
 * global catch-all, while every other exception still falls through to it.
 */
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class AssistantExceptionHandler {

    @ExceptionHandler(AssistantException.class)
    public ResponseEntity<Map<String, Object>> handleAssistant(AssistantException ex) {
        HttpStatus status = ex.getStatus();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", status.value());
        body.put("error", ex.getCode());
        body.put("code", ex.getCode());
        body.put("message", ex.getMessage());
        body.put("timestamp", LocalDateTime.now());
        return ResponseEntity.status(status).body(body);
    }

    @ExceptionHandler(AssistantUnavailableException.class)
    public ResponseEntity<Map<String, Object>> handleUnavailable(AssistantUnavailableException ex) {
        return handleAssistant(ex);
    }

    @ExceptionHandler(AssistantRateLimitException.class)
    public ResponseEntity<Map<String, Object>> handleRateLimit(AssistantRateLimitException ex) {
        return handleAssistant(ex);
    }
}
