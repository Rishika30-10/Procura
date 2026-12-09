package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record AddRequisitionItemRequest(
    Long itemId,
    @NotBlank @Size(max = 300) String itemDescription,
    @NotNull @Positive Integer quantity,
    @NotNull @PositiveOrZero BigDecimal estimatedUnitPrice
) {}
