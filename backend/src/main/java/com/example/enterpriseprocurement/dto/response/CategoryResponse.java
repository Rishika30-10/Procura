package com.example.enterpriseprocurement.dto.response;

import java.time.LocalDateTime;

public record CategoryResponse(
    Long categoryId,
    String name,
    String description,
    Long parentCategoryId,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
