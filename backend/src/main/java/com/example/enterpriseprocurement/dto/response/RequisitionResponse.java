package com.example.enterpriseprocurement.dto.response;

import com.example.enterpriseprocurement.enums.Priority;
import com.example.enterpriseprocurement.enums.PrStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record RequisitionResponse(
    Long prId,
    String prNumber,
    String title,
    String justification,
    PrStatus status,
    Priority priority,
    UserSummary requester,
    DepartmentSummary department,
    LocalDate requiredByDate,
    BigDecimal totalAmount,
    Integer currentLevel,
    Long approvalRuleId,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    List<RequisitionItemResponse> items,
    List<ApprovalStepResponse> approvalSteps
) {}
