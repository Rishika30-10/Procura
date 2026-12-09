package com.example.enterpriseprocurement.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record SupplierPerformanceResponse(
    Long id,
    Long supplierId,
    Long poId,
    Boolean onTime,
    Integer deliveryDelayDays,
    Integer qualityScore,
    Integer complianceScore,
    String remarks,
    LocalDate reviewDate,
    LocalDateTime createdAt
) {}
