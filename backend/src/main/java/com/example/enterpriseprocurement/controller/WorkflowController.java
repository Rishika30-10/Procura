package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.dto.response.ApprovalStepResponse;
import com.example.enterpriseprocurement.service.ApprovalService;
import com.example.enterpriseprocurement.service.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Workflow monitoring endpoints that do not belong to a single step.
 */
@RestController
@RequestMapping("/api/workflow")
@Tag(name = "Workflow", description = "Approval workflow monitoring")
public class WorkflowController {

    private final ApprovalService approvalService;
    private final CurrentUserService currentUserService;

    public WorkflowController(ApprovalService approvalService, CurrentUserService currentUserService) {
        this.approvalService = approvalService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/overdue")
    @Operation(summary = "List overdue approvals (ADMIN, PROCUREMENT)")
    public ResponseEntity<ApiResponse<List<ApprovalStepResponse>>> overdue() {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN, AppConstants.ROLE_PROCUREMENT);
        return ResponseEntity.ok(ApiResponse.ok(approvalService.getOverdueSteps()));
    }
}
