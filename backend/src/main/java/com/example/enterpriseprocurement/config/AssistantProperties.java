package com.example.enterpriseprocurement.config;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Configuration for the read-only AI assistant.
 * The Gemini API key is deliberately NOT a property: it is read only from the
 * GEMINI_API_KEY environment variable inside the client.
 */
@Component
@ConfigurationProperties(prefix = "assistant")
public class AssistantProperties {

    private static final Logger log = LoggerFactory.getLogger(AssistantProperties.class);

    private boolean enabled = false;
    private String provider = "gemini";
    private String model;
    private String apiKey;
    private String apiBase = "https://generativelanguage.googleapis.com/v1beta";
    private int maxOutputTokens = 800;
    private int maxHistory = 10;
    private int rateLimitPerMinute = 10;
    private String fallbackModel = "";
    private int maxRetries = 3;
    private int connectTimeoutSeconds = 10;
    private int readTimeoutSeconds = 60;

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }

    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }

    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }

    public String getApiKey() { return apiKey; }
    public void setApiKey(String apiKey) { this.apiKey = apiKey; }

    public String getApiBase() { return apiBase; }
    public void setApiBase(String apiBase) { this.apiBase = apiBase; }

    public int getMaxOutputTokens() { return maxOutputTokens; }
    public void setMaxOutputTokens(int maxOutputTokens) { this.maxOutputTokens = maxOutputTokens; }

    public int getMaxHistory() { return maxHistory; }
    public void setMaxHistory(int maxHistory) { this.maxHistory = maxHistory; }

    public int getRateLimitPerMinute() { return rateLimitPerMinute; }
    public void setRateLimitPerMinute(int rateLimitPerMinute) { this.rateLimitPerMinute = rateLimitPerMinute; }

    public String getFallbackModel() { return fallbackModel; }
    public void setFallbackModel(String fallbackModel) { this.fallbackModel = fallbackModel; }

    public int getMaxRetries() { return maxRetries; }
    public void setMaxRetries(int maxRetries) { this.maxRetries = maxRetries; }

    public int getConnectTimeoutSeconds() { return connectTimeoutSeconds; }
    public void setConnectTimeoutSeconds(int connectTimeoutSeconds) { this.connectTimeoutSeconds = connectTimeoutSeconds; }

    public int getReadTimeoutSeconds() { return readTimeoutSeconds; }
    public void setReadTimeoutSeconds(int readTimeoutSeconds) { this.readTimeoutSeconds = readTimeoutSeconds; }

    @PostConstruct
    void logStartupConfiguration() {
        String envKey = System.getenv("GEMINI_API_KEY");
        boolean keyPresent = envKey != null && !envKey.isBlank();
        log.info("Assistant configuration: enabled={}, GEMINI_API_KEY present={}, model={}",
            enabled, keyPresent, model);
    }
}
