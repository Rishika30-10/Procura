package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.common.response.PagedResponse;
import com.example.enterpriseprocurement.dto.request.CancelPoRequest;
import com.example.enterpriseprocurement.dto.request.CreateGoodsReceiptRequest;
import com.example.enterpriseprocurement.dto.request.CreatePurchaseOrderRequest;
import com.example.enterpriseprocurement.dto.response.GoodsReceiptResponse;
import com.example.enterpriseprocurement.dto.response.PoStatusHistoryResponse;
import com.example.enterpriseprocurement.dto.response.PurchaseOrderResponse;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.enums.PoStatus;
import com.example.enterpriseprocurement.service.CurrentUserService;
import com.example.enterpriseprocurement.service.GoodsReceiptService;
import com.example.enterpriseprocurement.report.PurchaseOrderPdfGenerator;
import com.example.enterpriseprocurement.service.PurchaseOrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/purchase-orders")
@Tag(name = "Purchase Orders", description = "PO lifecycle management and goods receipts")
public class PurchaseOrderController {

    private final PurchaseOrderService poService;
    private final GoodsReceiptService grService;
    private final CurrentUserService currentUserService;
    private final PurchaseOrderPdfGenerator poPdfGenerator;

    public PurchaseOrderController(
        PurchaseOrderService poService,
        GoodsReceiptService grService,
        CurrentUserService currentUserService,
        PurchaseOrderPdfGenerator poPdfGenerator
    ) {
        this.poService = poService;
        this.grService = grService;
        this.currentUserService = currentUserService;
        this.poPdfGenerator = poPdfGenerator;
    }

    // ── PO CRUD & Lifecycle ───────────────────────────────────────────────────

    @PostMapping
    @Operation(summary = "Create a Purchase Order from an APPROVED requisition (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> create(
        @Valid @RequestBody CreatePurchaseOrderRequest req
    ) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.created(poService.create(req, actor)));
    }

    @GetMapping
    @Operation(summary = "List purchase orders with optional status filter (PROCUREMENT, ADMIN, FINANCE)")
    public ResponseEntity<ApiResponse<PagedResponse<PurchaseOrderResponse>>> list(
        @RequestParam(required = false) PoStatus status,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN,
            AppConstants.ROLE_FINANCE);
        Page<PurchaseOrderResponse> result = poService.list(status, page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(result)));
    }

    @GetMapping("/tracking")
    @Operation(summary = "List open POs for procurement tracking (PROCUREMENT, ADMIN, FINANCE)")
    public ResponseEntity<ApiResponse<PagedResponse<PurchaseOrderResponse>>> tracking(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN,
            AppConstants.ROLE_FINANCE);
        Page<PurchaseOrderResponse> result = poService.listTracking(page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(result)));
    }

    @GetMapping("/my")
    @Operation(summary = "List POs for my own requisitions (any authenticated user)")
    public ResponseEntity<ApiResponse<PagedResponse<PurchaseOrderResponse>>> listMy(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        User actor = currentUserService.currentUser();
        Page<PurchaseOrderResponse> result = poService.listMy(actor, page, size);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(result)));
    }

    @GetMapping("/{poId}")
    @Operation(summary = "Get a Purchase Order (PROCUREMENT, ADMIN, FINANCE, or the PR requester)")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> getById(@PathVariable Long poId) {
        User actor = currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok(poService.getById(poId, actor)));
    }

    @GetMapping("/{poId}/history")
    @Operation(summary = "Get the PO status change history")
    public ResponseEntity<ApiResponse<List<PoStatusHistoryResponse>>> getHistory(@PathVariable Long poId) {
        User actor = currentUserService.currentUser();
        poService.getById(poId, actor); // enforces access
        return ResponseEntity.ok(ApiResponse.ok(poService.getHistory(poId)));
    }

    @GetMapping("/{poId}/pdf")
    @Operation(summary = "Download the purchase order as a PDF document")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long poId) {
        User actor = currentUserService.currentUser();
        PurchaseOrderResponse po = poService.getById(poId, actor); // enforces access rules
        byte[] pdf = poPdfGenerator.generate(po);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION,
                ContentDisposition.attachment().filename(po.poNumber() + ".pdf").build().toString())
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf);
    }

    @PutMapping("/{poId}")
    @Operation(summary = "Edit a PO while it is still in CREATED status (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> update(
        @PathVariable Long poId, @Valid @RequestBody CreatePurchaseOrderRequest req
    ) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok("PO updated.", poService.updateDraft(poId, req, actor)));
    }

    @PatchMapping("/{poId}/status")
    @Operation(summary = "Change PO status — action=send | acknowledge | close (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> changeStatus(
        @PathVariable Long poId, @RequestParam String action
    ) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok("PO status updated.", poService.changeStatus(poId, action, actor)));
    }

    @PostMapping("/{poId}/send")
    @Operation(summary = "Send PO to supplier — CREATED → SENT_TO_SUPPLIER (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> send(@PathVariable Long poId) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok("PO sent to supplier.", poService.send(poId, actor)));
    }

    @PostMapping("/{poId}/acknowledge")
    @Operation(summary = "SENT_TO_SUPPLIER → ACKNOWLEDGED (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> acknowledge(@PathVariable Long poId) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok("PO acknowledged.", poService.acknowledge(poId, actor)));
    }

    @PostMapping("/{poId}/close")
    @Operation(summary = "Close a received PO (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> close(@PathVariable Long poId) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok("PO closed.", poService.close(poId, actor)));
    }

    @PostMapping("/{poId}/cancel")
    @Operation(summary = "Cancel a PO (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> cancel(
        @PathVariable Long poId,
        @Valid @RequestBody CancelPoRequest req
    ) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok("PO cancelled.", poService.cancel(poId, req, actor)));
    }

    // ── Goods Receipts ────────────────────────────────────────────────────────

    @PostMapping("/{poId}/receipts")
    @Operation(summary = "Record a goods receipt against a PO (PROCUREMENT, ADMIN)")
    public ResponseEntity<ApiResponse<GoodsReceiptResponse>> createReceipt(
        @PathVariable Long poId,
        @Valid @RequestBody CreateGoodsReceiptRequest req
    ) {
        User actor = currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.created(grService.create(poId, req, actor)));
    }

    @GetMapping("/{poId}/receipts")
    @Operation(summary = "List goods receipts for a PO")
    public ResponseEntity<ApiResponse<List<GoodsReceiptResponse>>> listReceipts(@PathVariable Long poId) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN,
            AppConstants.ROLE_FINANCE);
        return ResponseEntity.ok(ApiResponse.ok(grService.listForPo(poId)));
    }

    @GetMapping("/receipts")
    @Operation(summary = "List goods receipts across all POs (PROCUREMENT, ADMIN, FINANCE)")
    public ResponseEntity<ApiResponse<PagedResponse<GoodsReceiptResponse>>> listAllReceipts(
        @RequestParam(required = false) Long poId,
        @RequestParam(required = false) Long supplierId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN,
            AppConstants.ROLE_FINANCE);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(
            grService.listAll(poId, supplierId, from, to, page, size))));
    }

    @GetMapping("/receipts/{grId}")
    @Operation(summary = "Get a specific goods receipt by ID")
    public ResponseEntity<ApiResponse<GoodsReceiptResponse>> getReceipt(@PathVariable Long grId) {
        currentUserService.requireAnyRole(AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_ADMIN,
            AppConstants.ROLE_FINANCE);
        return ResponseEntity.ok(ApiResponse.ok(grService.getById(grId)));
    }
}
