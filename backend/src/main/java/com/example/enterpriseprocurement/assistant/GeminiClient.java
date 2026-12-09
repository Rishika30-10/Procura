package com.example.enterpriseprocurement.assistant;

import com.example.enterpriseprocurement.config.AssistantProperties;
import com.example.enterpriseprocurement.exception.AssistantException;
import com.example.enterpriseprocurement.exception.AssistantRateLimitException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.concurrent.ThreadLocalRandom;

/**
 * Google Gemini implementation of {@link AiClient}.
 * The API key comes from the bound assistant.api-key property, which is populated
 * from the GEMINI_API_KEY environment variable. It is never stored, logged or returned.
 */
@Component
public class GeminiClient implements AiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);

    static final String BUSY_MESSAGE = "The assistant is busy, please try again in a minute.";
    static final String UNAVAILABLE_MESSAGE = "The assistant is temporarily unavailable. Please try again.";
    static final String OVERLOADED_MESSAGE = "The assistant is very busy right now. Please try again in a minute.";

    private static final int[] BACKOFFS_MS = {1000, 2000, 4000};

    private final AssistantProperties properties;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    public GeminiClient(AssistantProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(properties.getConnectTimeoutSeconds() * 1000);
        factory.setReadTimeout(properties.getReadTimeoutSeconds() * 1000);
        this.restClient = RestClient.builder().requestFactory(factory).build();
    }

    @Override
    public JsonNode generate(JsonNode contents, String systemPrompt, JsonNode toolDeclarations,
                             int maxOutputTokens) {
        String apiKey = properties.getApiKey();
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("Assistant not configured: reason=key missing or blank");
            throw new AssistantException("NOT_CONFIGURED", HttpStatus.SERVICE_UNAVAILABLE,
                "Assistant is not configured");
        }
        String model = properties.getModel();
        if (model == null || model.isBlank() || isPlaceholderModel(model)) {
            log.warn("Assistant not configured: reason=model blank or placeholder model={}", model);
            throw new AssistantException("NOT_CONFIGURED", HttpStatus.SERVICE_UNAVAILABLE,
                "Assistant is not configured");
        }

        String payload = buildPayload(contents, systemPrompt, toolDeclarations, maxOutputTokens);

        try {
            return generateModel(model, payload, apiKey);
        } catch (AssistantException e) {
            if ("MODEL_OVERLOADED".equals(e.getCode())) {
                String fallback = properties.getFallbackModel();
                if (fallback != null && !fallback.isBlank()) {
                    log.warn("Gemini primary model overloaded; using fallback model {}", fallback);
                    return generateOnce(fallback, payload, apiKey);
                }
            }
            throw e;
        }
    }

    private JsonNode generateModel(String model, String payload, String apiKey) {
        int maxRetries = Math.max(0, properties.getMaxRetries());
        boolean rateLimitRetried = false;
        int retryCount = 0;

        while (true) {
            try {
                return generateOnce(model, payload, apiKey);
            } catch (AssistantRateLimitException e) {
                if (!rateLimitRetried) {
                    rateLimitRetried = true;
                    sleep(5000 + jitter());
                    continue;
                }
                throw e;
            } catch (AssistantException e) {
                boolean retryable = "MODEL_OVERLOADED".equals(e.getCode())
                    || "CONNECTION_ERROR".equals(e.getCode());
                if (retryable && retryCount < maxRetries) {
                    int delay = BACKOFFS_MS[Math.min(retryCount, BACKOFFS_MS.length - 1)] + jitter();
                    retryCount++;
                    sleep(delay);
                    continue;
                }
                if ("CONNECTION_ERROR".equals(e.getCode())) {
                    throw new AssistantException("PROVIDER_ERROR", HttpStatus.BAD_GATEWAY,
                        UNAVAILABLE_MESSAGE);
                }
                throw e;
            }
        }
    }

    private JsonNode generateOnce(String model, String payload, String apiKey) {
        try {
            String raw = restClient.post()
                .uri(properties.getApiBase() + "/models/" + model + ":generateContent")
                .header("x-goog-api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .body(String.class);

            if (raw == null || raw.isBlank()) {
                log.warn("Gemini provider error: status=200, message=empty response body");
                throw new AssistantException("PROVIDER_ERROR", HttpStatus.BAD_GATEWAY,
                    UNAVAILABLE_MESSAGE);
            }
            return objectMapper.readTree(raw);
        } catch (RestClientResponseException e) {
            int status = e.getStatusCode().value();
            String providerMessage = extractProviderMessage(e.getResponseBodyAsString());
            log.warn("Gemini provider error: status={}, message={}", status, providerMessage);

            if (status == 429 || containsIgnoreCase(providerMessage, "RESOURCE_EXHAUSTED")) {
                throw new AssistantRateLimitException(BUSY_MESSAGE);
            }
            if (status == 503) {
                throw new AssistantException("MODEL_OVERLOADED", HttpStatus.SERVICE_UNAVAILABLE,
                    OVERLOADED_MESSAGE);
            }
            if (status == 401 || status == 403
                    || containsIgnoreCase(providerMessage, "API key not valid")
                    || containsIgnoreCase(providerMessage, "API_KEY_INVALID")
                    || containsIgnoreCase(providerMessage, "PERMISSION_DENIED")
                    || containsIgnoreCase(providerMessage, "invalid api key")) {
                throw new AssistantException("INVALID_KEY", HttpStatus.UNAUTHORIZED,
                    "The assistant API key is invalid or not authorized.");
            }
            if (status == 404
                    || containsIgnoreCase(providerMessage, "not found")
                    || containsIgnoreCase(providerMessage, "NOT_FOUND")
                    || containsIgnoreCase(providerMessage, "is not found")) {
                throw new AssistantException("MODEL_NOT_FOUND", HttpStatus.NOT_FOUND,
                    "The configured assistant model was not found.");
            }
            throw new AssistantException("PROVIDER_ERROR", HttpStatus.BAD_GATEWAY,
                UNAVAILABLE_MESSAGE);
        } catch (ResourceAccessException e) {
            Throwable root = rootCause(e);
            log.warn("Gemini provider error: status=timeout, message={}: {}",
                root.getClass().getName(), root.getMessage());
            throw new AssistantException("CONNECTION_ERROR", HttpStatus.BAD_GATEWAY,
                UNAVAILABLE_MESSAGE);
        } catch (AssistantException e) {
            throw e;
        } catch (Exception e) {
            Throwable root = rootCause(e);
            log.warn("Gemini provider error: status=unknown, message={}: {}",
                root.getClass().getName(), root.getMessage());
            throw new AssistantException("PROVIDER_ERROR", HttpStatus.BAD_GATEWAY,
                UNAVAILABLE_MESSAGE);
        }
    }

    private String buildPayload(JsonNode contents, String systemPrompt, JsonNode toolDeclarations,
                                int maxOutputTokens) {
        ObjectNode body = objectMapper.createObjectNode();

        ObjectNode systemInstruction = body.putObject("systemInstruction");
        systemInstruction.putArray("parts").addObject().put("text", systemPrompt);

        body.set("contents", contents);

        if (toolDeclarations != null && toolDeclarations.isArray() && !toolDeclarations.isEmpty()) {
            ObjectNode tools = body.putArray("tools").addObject();
            tools.set("functionDeclarations", toolDeclarations);
        }

        body.putObject("generationConfig").put("maxOutputTokens", maxOutputTokens);
        return body.toString();
    }

    private boolean isPlaceholderModel(String model) {
        String normalized = model.trim().toLowerCase();
        return normalized.equals("your-model-here")
            || normalized.equals("<model from ai studio>")
            || normalized.equals("model")
            || normalized.contains("placeholder")
            || normalized.contains("changeme");
    }

    private String extractProviderMessage(String body) {
        if (body == null || body.isBlank()) {
            return "";
        }
        try {
            JsonNode node = objectMapper.readTree(body);
            if (node.has("error")) {
                String message = node.path("error").path("message").asText("");
                if (!message.isBlank()) {
                    return message;
                }
            }
            if (node.has("message")) {
                String message = node.path("message").asText("");
                if (!message.isBlank()) {
                    return message;
                }
            }
        } catch (Exception ignored) {
            // Fall back to the raw body below.
        }
        String compact = body.replaceAll("\\s+", " ").trim();
        return compact.length() > 500 ? compact.substring(0, 500) : compact;
    }

    private boolean containsIgnoreCase(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle.toLowerCase());
    }

    private Throwable rootCause(Throwable throwable) {
        Throwable current = throwable;
        while (current.getCause() != null && current.getCause() != current) {
            current = current.getCause();
        }
        return current;
    }

    private int jitter() {
        return ThreadLocalRandom.current().nextInt(0, 251);
    }

    private void sleep(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
    }
}