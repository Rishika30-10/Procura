package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record CreatePerformanceRequest(
    Long poId,
    @NotNull @Min(1) @Max(5) Integer qualityScore,
    @NotNull @Min(1) @Max(5) Integer complianceScore,
    Boolean onTime,
    Integer deliveryDelayDays,
    @Size(max = 300) String remarks,
    LocalDate reviewDate
) {}
