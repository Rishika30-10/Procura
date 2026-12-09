package com.example.enterpriseprocurement.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ItemResponse(
    Long itemId,
    String name,
    String unit,
    BigDecimal standardPrice,
    Boolean isActive,
    CategoryResponse category,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
