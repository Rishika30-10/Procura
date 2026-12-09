package com.example.enterpriseprocurement.assistant;

import com.fasterxml.jackson.databind.JsonNode;

/**
 * Provider-neutral contract for one model turn.
 * Implementations own their wire format; callers deal in conversation contents,
 * a system prompt, tool declarations and a token budget.
 */
public interface AiClient {

    /**
     * Performs a single generateContent-style call and returns the raw response tree.
     *
     * @param contents      conversation contents, provider-shaped by the caller's contract
     * @param systemPrompt  system instruction text
     * @param toolDeclarations array of function declarations (may be empty)
     * @param maxOutputTokens token budget for the completion
     * @return provider response as a JSON tree
     */
    JsonNode generate(JsonNode contents, String systemPrompt, JsonNode toolDeclarations, int maxOutputTokens);
}
