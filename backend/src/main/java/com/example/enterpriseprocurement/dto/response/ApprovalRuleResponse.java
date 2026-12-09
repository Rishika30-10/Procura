package com.example.enterpriseprocurement.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record ApprovalRuleResponse(
    Long ruleId,
    String name,
    BigDecimal minAmount,
    BigDecimal maxAmount,
    DepartmentSummary department,
    CategoryResponse category,
    Boolean isActive,
    List<ApprovalRuleLevelResponse> levels,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public record ApprovalRuleLevelResponse(
        Long levelId,
        Integer levelNo,
        String approverRole
    ) {}
}
