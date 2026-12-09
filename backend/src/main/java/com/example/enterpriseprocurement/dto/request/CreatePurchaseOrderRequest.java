package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CreatePurchaseOrderRequest(
    @NotNull Long prId,
    @NotNull Long supplierId,
    LocalDate expectedDeliveryDate,
    @Size(max = 200) String paymentTerms,
    @Size(max = 300) String deliveryAddress,
    @Size(max = 500) String notes,
    @NotEmpty @Valid List<PoItemRequest> items
) {
    public record PoItemRequest(
        @NotNull Long prItemId,
        @NotNull @Positive Integer quantityOrdered,
        @NotNull @PositiveOrZero BigDecimal unitPrice
    ) {}
}
