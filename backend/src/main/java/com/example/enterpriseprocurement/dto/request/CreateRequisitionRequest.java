package com.example.enterpriseprocurement.dto.request;

import com.example.enterpriseprocurement.enums.Priority;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CreateRequisitionRequest(
    @NotBlank @Size(max = 200) String title,
    @Size(max = 1000) String justification,
    Priority priority,
    LocalDate requiredByDate,
    @Valid List<RequisitionItemRequest> items
) {
    public record RequisitionItemRequest(
        Long itemId,
        @NotBlank @Size(max = 300) String itemDescription,
        @NotNull @Positive Integer quantity,
        @NotNull @PositiveOrZero BigDecimal estimatedUnitPrice
    ) {}
}
