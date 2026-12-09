package com.example.enterpriseprocurement.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PoItemResponse(
    Long poItemId,
    Long prItemId,
    String itemDescription,
    Integer quantityOrdered,
    String unitOfMeasure,
    BigDecimal unitPrice,
    BigDecimal lineTotal,
    Integer quantityReceived,
    LocalDateTime createdAt
) {}
