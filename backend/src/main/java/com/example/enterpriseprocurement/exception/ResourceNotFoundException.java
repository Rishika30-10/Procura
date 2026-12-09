package com.example.enterpriseprocurement.exception;

public class ResourceNotFoundException extends RuntimeException {

    private final String resourceName;
    private final Long resourceId;

    public ResourceNotFoundException(String resourceName, Long resourceId) {
        super(resourceName + " not found with id: " + resourceId);
        this.resourceName = resourceName;
        this.resourceId = resourceId;
    }

    public ResourceNotFoundException(String resourceName, String field, Object value) {
        super(resourceName + " not found with " + field + ": " + value);
        this.resourceName = resourceName;
        this.resourceId = null;
    }

    public String getResourceName() { return resourceName; }
    public Long getResourceId() { return resourceId; }
}

