package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record UpdateDepartmentRequest(
    @Size(max = 100) String name,
    @PositiveOrZero BigDecimal budgetLimit,
    Long headUserId,
    Boolean isActive
) {}
