package com.example.enterpriseprocurement.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Standardized API response wrapper for all endpoints.
 * Ensures consistent response shape across the entire API.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(
    boolean success,
    String message,
    T data
) {
    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, null, data);
    }

    public static <T> ApiResponse<T> ok(String message, T data) {
        return new ApiResponse<>(true, message, data);
    }

    public static <T> ApiResponse<T> created(T data) {
        return new ApiResponse<>(true, "Created successfully", data);
    }

    public static ApiResponse<Void> noContent(String message) {
        return new ApiResponse<>(true, message, null);
    }
}

