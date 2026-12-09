package com.example.enterpriseprocurement.dto.response;

/**
 * Lightweight user reference embedded in other responses.
 * Component order is (id, full name, email) — keep it in step with the call sites,
 * which construct this positionally as (userId, getFullName(), getEmail()).
 */
public record UserSummary(Long userId, String fullName, String email) {}
