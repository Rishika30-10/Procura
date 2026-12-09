package com.example.enterpriseprocurement.exception;

import org.springframework.http.HttpStatus;

/**
 * Raised when the per-user rate limit, or the provider's own quota, is exhausted.
 * Mapped to HTTP 429 by {@link AssistantExceptionHandler}.
 */
public class AssistantRateLimitException extends AssistantException {

    public AssistantRateLimitException(String message) {
        super("RATE_LIMITED", HttpStatus.TOO_MANY_REQUESTS, message);
    }
}
