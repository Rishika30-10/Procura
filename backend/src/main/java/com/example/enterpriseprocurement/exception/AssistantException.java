package com.example.enterpriseprocurement.exception;

import org.springframework.http.HttpStatus;

/**
 * Base type for assistant failures that carry a stable, machine-readable error code
 * and an HTTP status. The handler turns these into JSON responses whose {@code error}
 * field is one of NOT_CONFIGURED, INVALID_KEY, MODEL_NOT_FOUND, RATE_LIMITED or
 * PROVIDER_ERROR.
 */
public class AssistantException extends RuntimeException {

    private final String code;
    private final HttpStatus status;

    public AssistantException(String code, HttpStatus status, String message) {
        super(message);
        this.code = code;
        this.status = status;
    }

    public String getCode() {
        return code;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
