package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.common.response.PagedResponse;
import com.example.enterpriseprocurement.dto.request.CreateApprovalRuleRequest;
import com.example.enterpriseprocurement.dto.response.ApprovalRuleResponse;
import com.example.enterpriseprocurement.service.ApprovalRuleService;
import com.example.enterpriseprocurement.service.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/approval-rules")
@Tag(name = "Approval Rules", description = "Approval rule configuration (ADMIN)")
public class ApprovalRuleController {

    private final ApprovalRuleService ruleService;
    private final CurrentUserService currentUserService;

    public ApprovalRuleController(ApprovalRuleService ruleService, CurrentUserService currentUserService) {
        this.ruleService = ruleService;
        this.currentUserService = currentUserService;
    }

    @PostMapping
    @Operation(summary = "Create an approval rule (ADMIN)")
    public ResponseEntity<ApiResponse<ApprovalRuleResponse>> create(@Valid @RequestBody CreateApprovalRuleRequest req) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(ruleService.create(req)));
    }

    @GetMapping
    @Operation(summary = "List approval rules (ADMIN, FINANCE)")
    public ResponseEntity<ApiResponse<PagedResponse<ApprovalRuleResponse>>> list(
        @RequestParam(defaultValue = "false") Boolean activeOnly,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN, AppConstants.ROLE_FINANCE);
        Page<ApprovalRuleResponse> result = ruleService.list(activeOnly, null, page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(result)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get approval rule by ID (ADMIN, FINANCE)")
    public ResponseEntity<ApiResponse<ApprovalRuleResponse>> getById(@PathVariable Long id) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN, AppConstants.ROLE_FINANCE);
        return ResponseEntity.ok(ApiResponse.ok(ruleService.getById(id)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update approval rule (ADMIN)")
    public ResponseEntity<ApiResponse<ApprovalRuleResponse>> update(
        @PathVariable Long id, @Valid @RequestBody CreateApprovalRuleRequest req
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok("Rule updated.", ruleService.update(id, req)));
    }

    @PatchMapping("/{id}/active")
    @Operation(summary = "Activate or deactivate a rule (ADMIN)")
    public ResponseEntity<ApiResponse<ApprovalRuleResponse>> setActive(
        @PathVariable Long id, @RequestParam Boolean active
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok("Rule updated.", ruleService.setActive(id, active)));
    }
}
