package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.common.response.PagedResponse;
import com.example.enterpriseprocurement.dto.request.CreatePerformanceRequest;
import com.example.enterpriseprocurement.dto.request.CreateSupplierRequest;
import com.example.enterpriseprocurement.dto.request.UpdateSupplierStatusRequest;
import com.example.enterpriseprocurement.dto.response.*;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.enums.SupplierStatus;
import com.example.enterpriseprocurement.service.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/suppliers")
@Tag(name = "Suppliers", description = "Supplier management and performance tracking")
public class SupplierController {

    private final SupplierService supplierService;
    private final SupplierDocumentService documentService;
    private final SupplierPerformanceService performanceService;
    private final CurrentUserService currentUserService;

    public SupplierController(
        SupplierService supplierService,
        SupplierDocumentService documentService,
        SupplierPerformanceService performanceService,
        CurrentUserService currentUserService
    ) {
        this.supplierService = supplierService;
        this.documentService = documentService;
        this.performanceService = performanceService;
        this.currentUserService = currentUserService;
    }

    // ── Supplier CRUD ─────────────────────────────────────────────────────────

    @PostMapping
    @Operation(summary = "Register a new supplier (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<SupplierResponse>> create(@Valid @RequestBody CreateSupplierRequest req) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.created(supplierService.create(req)));
    }

    @GetMapping
    @Operation(summary = "List suppliers with optional status/search filter (PROCUREMENT, ADMIN, FINANCE)")
    public ResponseEntity<ApiResponse<PagedResponse<SupplierResponse>>> list(
        @RequestParam(required = false) SupplierStatus status,
        @RequestParam(required = false) String search,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN,
            AppConstants.ROLE_FINANCE);
        Page<SupplierResponse> result = supplierService.list(status, search, page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(result)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get supplier by ID (PROCUREMENT, ADMIN, FINANCE)")
    public ResponseEntity<ApiResponse<SupplierResponse>> getById(@PathVariable Long id) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN,
            AppConstants.ROLE_FINANCE);
        return ResponseEntity.ok(ApiResponse.ok(supplierService.getById(id)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update supplier profile (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<SupplierResponse>> update(
        @PathVariable Long id, @Valid @RequestBody CreateSupplierRequest req
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok("Supplier updated.", supplierService.update(id, req)));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update supplier status (PROCUREMENT, ADMIN). Unverified suppliers cannot be activated.")
    public ResponseEntity<ApiResponse<SupplierResponse>> updateStatus(
        @PathVariable Long id, @Valid @RequestBody UpdateSupplierStatusRequest req
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok("Status updated.", supplierService.updateStatus(id, req)));
    }

    // ── Documents ─────────────────────────────────────────────────────────────

    @PostMapping("/{id}/documents")
    @Operation(summary = "Upload a supplier document (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<SupplierDocumentResponse>> uploadDocument(
        @PathVariable Long id,
        @RequestParam String docType,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate expiryDate,
        @RequestParam MultipartFile file
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.created(documentService.upload(id, docType, expiryDate, file)));
    }

    @GetMapping("/{id}/documents")
    @Operation(summary = "List supplier documents (PROCUREMENT, ADMIN, FINANCE)")
    public ResponseEntity<ApiResponse<List<SupplierDocumentResponse>>> listDocuments(@PathVariable Long id) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN,
            AppConstants.ROLE_FINANCE);
        return ResponseEntity.ok(ApiResponse.ok(documentService.listForSupplier(id)));
    }

    @PatchMapping("/{supplierId}/documents/{docId}/verify")
    @Operation(summary = "Verify a supplier document (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<SupplierDocumentResponse>> verifyDocument(
        @PathVariable Long supplierId, @PathVariable Long docId
    ) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok("Document verified.",
            documentService.verify(supplierId, docId, actor)));
    }

    @DeleteMapping("/{supplierId}/documents/{docId}")
    @Operation(summary = "Delete a supplier document (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<Void>> deleteDocument(
        @PathVariable Long supplierId, @PathVariable Long docId
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        documentService.delete(supplierId, docId);
        return ResponseEntity.ok(ApiResponse.noContent("Document deleted."));
    }

    // ── Performance ───────────────────────────────────────────────────────────

    @PostMapping("/{id}/performance")
    @Operation(summary = "Record a supplier performance review (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<SupplierPerformanceResponse>> recordPerformance(
        @PathVariable Long id, @Valid @RequestBody CreatePerformanceRequest req
    ) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.created(performanceService.create(id, req, actor)));
    }

    @GetMapping("/{id}/performance")
    @Operation(summary = "List supplier performance history (PROCUREMENT, ADMIN, FINANCE)")
    public ResponseEntity<ApiResponse<PagedResponse<SupplierPerformanceResponse>>> listPerformance(
        @PathVariable Long id,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN,
            AppConstants.ROLE_FINANCE);
        return ResponseEntity.ok(ApiResponse.ok(
            PagedResponse.from(performanceService.list(id, page, size))));
    }
}
