package com.example.enterpriseprocurement.dto.response;

import com.example.enterpriseprocurement.enums.StepStatus;

import java.time.LocalDateTime;

public record ApprovalStepResponse(
    Long stepId,
    Integer levelNo,
    String approverRole,
    UserSummary approver,
    StepStatus status,
    String comments,
    LocalDateTime dueDate,
    LocalDateTime actedAt,
    boolean overdue
) {}
