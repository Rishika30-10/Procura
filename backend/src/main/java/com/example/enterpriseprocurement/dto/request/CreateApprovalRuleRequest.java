package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record CreateApprovalRuleRequest(
    @NotBlank @Size(max = 100) String name,
    @NotNull @PositiveOrZero BigDecimal minAmount,
    @NotNull @Positive BigDecimal maxAmount,
    Long departmentId,
    Long categoryId,
    @NotEmpty @Valid List<ApprovalLevelRequest> levels
) {
    public record ApprovalLevelRequest(
        @NotNull @Min(1) Integer levelNo,
        @NotBlank String approverRole
    ) {}
}
