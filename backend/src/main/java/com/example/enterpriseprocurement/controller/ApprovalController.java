package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.common.response.PagedResponse;
import com.example.enterpriseprocurement.dto.request.ApproveStepRequest;
import com.example.enterpriseprocurement.dto.request.RejectStepRequest;
import com.example.enterpriseprocurement.dto.response.ApprovalStepResponse;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.service.ApprovalService;
import com.example.enterpriseprocurement.service.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/approvals")
@Tag(name = "Approvals", description = "Approval inbox for purchase requisitions")
public class ApprovalController {

    private final ApprovalService approvalService;
    private final CurrentUserService currentUserService;

    public ApprovalController(ApprovalService approvalService, CurrentUserService currentUserService) {
        this.approvalService = approvalService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/pending")
    @Operation(summary = "Get paginated pending approval steps (MANAGER, DEPT_HEAD, FINANCE, ADMIN)")
    public ResponseEntity<ApiResponse<PagedResponse<ApprovalStepResponse>>> pendingApprovals(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        User actor = currentUserService.requireAnyRole(
            AppConstants.ROLE_MANAGER, AppConstants.ROLE_DEPT_HEAD,
            AppConstants.ROLE_FINANCE, AppConstants.ROLE_ADMIN);
        Page<ApprovalStepResponse> result = approvalService.getPendingApprovals(actor, page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(result)));
    }

    @GetMapping("/history")
    @Operation(summary = "Get my approval actions (approvals and rejections)")
    public ResponseEntity<ApiResponse<PagedResponse<ApprovalStepResponse>>> approvalHistory(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        User actor = currentUserService.requireAnyRole(
            AppConstants.ROLE_MANAGER, AppConstants.ROLE_DEPT_HEAD,
            AppConstants.ROLE_FINANCE, AppConstants.ROLE_ADMIN);
        Page<ApprovalStepResponse> result = approvalService.getApprovalHistory(actor, page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(result)));
    }

    @GetMapping("/my-pending")
    @Operation(summary = "Get my pending approval steps (simple list)")
    public ResponseEntity<ApiResponse<List<ApprovalStepResponse>>> myPending() {
        User actor = currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok(approvalService.getMyPendingApprovals(actor)));
    }

    @PostMapping("/{stepId}/approve")
    @Operation(summary = "Approve an approval step (assigned approver only)")
    public ResponseEntity<ApiResponse<ApprovalStepResponse>> approve(
        @PathVariable Long stepId, @Valid @RequestBody ApproveStepRequest req
    ) {
        User actor = currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok("Step approved.", approvalService.approve(stepId, req, actor)));
    }

    @PostMapping("/{stepId}/reject")
    @Operation(summary = "Reject an approval step (assigned approver only, comment required)")
    public ResponseEntity<ApiResponse<ApprovalStepResponse>> reject(
        @PathVariable Long stepId, @Valid @RequestBody RejectStepRequest req
    ) {
        User actor = currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok("Step rejected.", approvalService.reject(stepId, req, actor)));
    }

    @GetMapping("/requisition/{prId}")
    @Operation(summary = "Get all approval steps for a requisition")
    public ResponseEntity<ApiResponse<List<ApprovalStepResponse>>> getForPr(@PathVariable Long prId) {
        currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok(approvalService.getStepsForPr(prId)));
    }

    @GetMapping("/overdue")
    @Operation(summary = "Get overdue approval steps (ADMIN, PROCUREMENT)")
    public ResponseEntity<ApiResponse<List<ApprovalStepResponse>>> overdue() {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN, AppConstants.ROLE_PROCUREMENT);
        return ResponseEntity.ok(ApiResponse.ok(approvalService.getOverdueSteps()));
    }
}
