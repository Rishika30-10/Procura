package com.example.enterpriseprocurement.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record RequisitionItemResponse(
    Long prItemId,
    Long masterItemId,
    String itemDescription,
    Integer quantity,
    String unitOfMeasure,
    BigDecimal estimatedUnitPrice,
    BigDecimal lineTotal,
    CategoryResponse category,
    LocalDateTime createdAt
) {}
