package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.common.response.PagedResponse;
import com.example.enterpriseprocurement.dto.request.AddRequisitionItemRequest;
import com.example.enterpriseprocurement.dto.request.CreateRequisitionRequest;
import com.example.enterpriseprocurement.dto.response.ApprovalStepResponse;
import com.example.enterpriseprocurement.dto.response.RequisitionResponse;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.enums.PrStatus;
import com.example.enterpriseprocurement.service.ApprovalService;
import com.example.enterpriseprocurement.service.CurrentUserService;
import com.example.enterpriseprocurement.service.RequisitionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/requisitions")
@Tag(name = "Purchase Requisitions", description = "PR creation, item management, submission and approval workflow")
public class RequisitionController {

    private final RequisitionService requisitionService;
    private final ApprovalService approvalService;
    private final CurrentUserService currentUserService;

    public RequisitionController(
        RequisitionService requisitionService,
        ApprovalService approvalService,
        CurrentUserService currentUserService
    ) {
        this.requisitionService = requisitionService;
        this.approvalService = approvalService;
        this.currentUserService = currentUserService;
    }

    @PostMapping
    @Operation(summary = "Create a new purchase requisition (any authenticated user)")
    public ResponseEntity<ApiResponse<RequisitionResponse>> create(@Valid @RequestBody CreateRequisitionRequest req) {
        User actor = currentUserService.currentUser();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.created(requisitionService.create(req, actor)));
    }

    @GetMapping("/my")
    @Operation(summary = "List my own requisitions")
    public ResponseEntity<ApiResponse<PagedResponse<RequisitionResponse>>> listMine(
        @RequestParam(required = false) PrStatus status,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        User actor = currentUserService.currentUser();
        Page<RequisitionResponse> result = requisitionService.listMine(actor, status, page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(result)));
    }

    @GetMapping
    @Operation(summary = "List all requisitions (PROCUREMENT, ADMIN, FINANCE)")
    public ResponseEntity<ApiResponse<PagedResponse<RequisitionResponse>>> listAll(
        @RequestParam(required = false) PrStatus status,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN, AppConstants.ROLE_PROCUREMENT,
            AppConstants.ROLE_FINANCE);
        Page<RequisitionResponse> result = requisitionService.listAll(status, page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(result)));
    }

    @GetMapping("/department")
    @Operation(summary = "List requisitions in my department (DEPT_HEAD, ADMIN)")
    public ResponseEntity<ApiResponse<PagedResponse<RequisitionResponse>>> listByDepartment(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_DEPT_HEAD, AppConstants.ROLE_ADMIN);
        Page<RequisitionResponse> result = requisitionService.listByDepartment(actor, page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(result)));
    }

    @GetMapping("/team")
    @Operation(summary = "List requisitions raised by my direct reports (MANAGER, ADMIN)")
    public ResponseEntity<ApiResponse<PagedResponse<RequisitionResponse>>> listTeam(
        @RequestParam(required = false) PrStatus status,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_MANAGER, AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(
            requisitionService.listTeam(actor, status, page, size))));
    }

    @GetMapping("/approved")
    @Operation(summary = "List APPROVED requisitions waiting for a PO (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<PagedResponse<RequisitionResponse>>> listApproved(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        Page<RequisitionResponse> result = requisitionService.listApproved(page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(result)));
    }

    @GetMapping("/{prId}")
    @Operation(summary = "Get requisition by ID (owner, approvers, department head, PROC, ADM, FIN)")
    public ResponseEntity<ApiResponse<RequisitionResponse>> getById(@PathVariable Long prId) {
        User actor = currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok(requisitionService.getById(prId, actor)));
    }

    @GetMapping("/{prId}/history")
    @Operation(summary = "Get the approval timeline for a requisition")
    public ResponseEntity<ApiResponse<List<ApprovalStepResponse>>> getHistory(@PathVariable Long prId) {
        User actor = currentUserService.currentUser();
        requisitionService.getById(prId, actor); // enforces access
        return ResponseEntity.ok(ApiResponse.ok(approvalService.getStepsForPr(prId)));
    }

    @PutMapping("/{prId}")
    @Operation(summary = "Update a DRAFT requisition (owner only)")
    public ResponseEntity<ApiResponse<RequisitionResponse>> update(
        @PathVariable Long prId, @Valid @RequestBody CreateRequisitionRequest req
    ) {
        User actor = currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok("Requisition updated.",
            requisitionService.update(prId, req, actor)));
    }

    @PostMapping("/{prId}/items")
    @Operation(summary = "Add an item to a DRAFT requisition (owner only)")
    public ResponseEntity<ApiResponse<RequisitionResponse>> addItem(
        @PathVariable Long prId, @Valid @RequestBody AddRequisitionItemRequest req
    ) {
        User actor = currentUserService.currentUser();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok("Item added.", requisitionService.addItem(prId, req, actor)));
    }

    @DeleteMapping("/{prId}/items/{prItemId}")
    @Operation(summary = "Remove an item from a DRAFT requisition (owner only)")
    public ResponseEntity<ApiResponse<RequisitionResponse>> removeItem(
        @PathVariable Long prId, @PathVariable Long prItemId
    ) {
        User actor = currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok("Item removed.",
            requisitionService.removeItem(prId, prItemId, actor)));
    }

    @PostMapping("/{prId}/submit")
    @Operation(summary = "Submit a DRAFT requisition for approval (owner only)")
    public ResponseEntity<ApiResponse<RequisitionResponse>> submit(@PathVariable Long prId) {
        User actor = currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok("Requisition submitted for approval.",
            requisitionService.submit(prId, actor)));
    }

    @PostMapping("/{prId}/cancel")
    @Operation(summary = "Cancel a requisition (owner, ADMIN or PROCUREMENT)")
    public ResponseEntity<ApiResponse<RequisitionResponse>> cancel(@PathVariable Long prId) {
        User actor = currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok("Requisition cancelled.",
            requisitionService.cancel(prId, actor)));
    }
}
