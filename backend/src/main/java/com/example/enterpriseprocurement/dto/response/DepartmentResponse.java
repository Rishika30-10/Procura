package com.example.enterpriseprocurement.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record DepartmentResponse(
    Long departmentId,
    String name,
    BigDecimal budgetLimit,
    Boolean isActive,
    UserSummary headUser,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
