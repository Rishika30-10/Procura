package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

/**
 * Chat request for the read-only assistant. Identity is never taken from here —
 * it comes from the X-User-Id header via CurrentUserService.
 */
public record AssistantChatRequest(
    @NotEmpty @Valid List<Message> messages
) {
    public record Message(
        @NotBlank String role,
        @NotBlank String content
    ) {}
}
