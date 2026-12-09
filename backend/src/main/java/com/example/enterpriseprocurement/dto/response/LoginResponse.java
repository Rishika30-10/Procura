package com.example.enterpriseprocurement.dto.response;

import java.util.List;

/**
 * Development-mode login response.
 * Does NOT contain a JWT token (Milestone 4 concern).
 * Returns user identity and roles for use with X-User-Id header.
 */
public record LoginResponse(
    Long userId,
    String email,
    String fullName,
    List<String> roles,
    String message
) {}
