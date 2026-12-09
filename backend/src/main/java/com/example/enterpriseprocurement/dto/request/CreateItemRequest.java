package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record CreateItemRequest(
    @NotBlank @Size(max = 150) String name,
    @NotNull Long categoryId,
    @NotBlank @Size(max = 30) String unit,
    @NotNull @PositiveOrZero BigDecimal standardPrice,
    Boolean isActive
) {}
