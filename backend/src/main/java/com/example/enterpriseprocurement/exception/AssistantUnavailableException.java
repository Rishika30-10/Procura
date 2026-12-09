package com.example.enterpriseprocurement.exception;

import org.springframework.http.HttpStatus;

/**
 * Raised when the AI assistant is disabled, unconfigured, or the provider fails.
 * Mapped to HTTP 503 (or a more specific status) by {@link AssistantExceptionHandler}.
 */
public class AssistantUnavailableException extends AssistantException {

    public AssistantUnavailableException(String code, HttpStatus status, String message) {
        super(code, status, message);
    }

    public AssistantUnavailableException(String message) {
        super("PROVIDER_ERROR", HttpStatus.SERVICE_UNAVAILABLE, message);
    }
}
