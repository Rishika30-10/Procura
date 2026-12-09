package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.dto.request.CancelPoRequest;
import com.example.enterpriseprocurement.dto.request.CreatePurchaseOrderRequest;
import com.example.enterpriseprocurement.dto.response.*;
import com.example.enterpriseprocurement.entity.*;
import com.example.enterpriseprocurement.enums.PoStatus;
import com.example.enterpriseprocurement.enums.PrStatus;
import com.example.enterpriseprocurement.enums.SupplierStatus;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ForbiddenException;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

/**
 * Purchase Order lifecycle management.
 * CREATED → SENT_TO_SUPPLIER → ACKNOWLEDGED → PARTIALLY_RECEIVED / RECEIVED → CLOSED | CANCELLED
 */
@Service
public class PurchaseOrderService {

    private final PurchaseOrderRepository poRepository;
    private final PoItemRepository poItemRepository;
    private final PoStatusHistoryRepository historyRepository;
    private final PurchaseRequisitionRepository prRepository;
    private final RequisitionItemRepository prItemRepository;
    private final SupplierRepository supplierRepository;
    private final GoodsReceiptRepository goodsReceiptRepository;
    private final MoneyCalculationService moneyService;
    private final DocumentNumberService documentNumberService;
    private final NotificationService notificationService;

    public PurchaseOrderService(
        PurchaseOrderRepository poRepository,
        PoItemRepository poItemRepository,
        PoStatusHistoryRepository historyRepository,
        PurchaseRequisitionRepository prRepository,
        RequisitionItemRepository prItemRepository,
        SupplierRepository supplierRepository,
        GoodsReceiptRepository goodsReceiptRepository,
        MoneyCalculationService moneyService,
        DocumentNumberService documentNumberService,
        NotificationService notificationService
    ) {
        this.poRepository = poRepository;
        this.poItemRepository = poItemRepository;
        this.historyRepository = historyRepository;
        this.prRepository = prRepository;
        this.prItemRepository = prItemRepository;
        this.supplierRepository = supplierRepository;
        this.goodsReceiptRepository = goodsReceiptRepository;
        this.moneyService = moneyService;
        this.documentNumberService = documentNumberService;
        this.notificationService = notificationService;
    }

    @Transactional
    public PurchaseOrderResponse create(CreatePurchaseOrderRequest req, User actor) {
        PurchaseRequisition pr = prRepository.findById(req.prId())
            .orElseThrow(() -> new ResourceNotFoundException("PurchaseRequisition", req.prId()));

        if (pr.getStatus() != PrStatus.APPROVED) {
            throw new BusinessException("PR_NOT_APPROVED",
                "Cannot create a PO from a requisition with status: " + pr.getStatus() +
                ". Only APPROVED requisitions can have a PO created.");
        }

        if (poRepository.existsByPurchaseRequisition_PrIdAndStatusNot(pr.getPrId(), PoStatus.CANCELLED)) {
            throw new BusinessException("PO_ALREADY_EXISTS",
                "An active Purchase Order already exists for requisition " + pr.getPrNumber() + ".");
        }

        Supplier supplier = supplierRepository.findById(req.supplierId())
            .orElseThrow(() -> new ResourceNotFoundException("Supplier", req.supplierId()));
        if (supplier.getStatus() != SupplierStatus.ACTIVE) {
            throw new BusinessException("SUPPLIER_NOT_ACTIVE",
                "Supplier '" + supplier.getName() + "' is " + supplier.getStatus() +
                ". Only ACTIVE suppliers can receive purchase orders.");
        }

        PurchaseOrder po = new PurchaseOrder();
        po.setPoNumber(documentNumberService.nextPoNumber());
        po.setPurchaseRequisition(pr);
        po.setSupplier(supplier);
        po.setCreatedBy(actor);
        po.setStatus(PoStatus.CREATED);
        po.setOrderDate(LocalDate.now());
        po.setExpectedDeliveryDate(req.expectedDeliveryDate());
        po.setPaymentTerms(req.paymentTerms());
        po.setDeliveryAddress(req.deliveryAddress());
        po.setNotes(req.notes());
        po.setTotalAmount(BigDecimal.ZERO);

        PurchaseOrder savedPo = poRepository.save(po);

        BigDecimal total = BigDecimal.ZERO;
        for (CreatePurchaseOrderRequest.PoItemRequest itemReq : req.items()) {
            RequisitionItem prItem = prItemRepository.findById(itemReq.prItemId())
                .orElseThrow(() -> new ResourceNotFoundException("RequisitionItem", itemReq.prItemId()));
            if (!prItem.getPurchaseRequisition().getPrId().equals(pr.getPrId())) {
                throw new BusinessException("ITEM_NOT_IN_PR",
                    "RequisitionItem " + itemReq.prItemId() + " does not belong to requisition " + pr.getPrNumber());
            }
            BigDecimal lineTotal = moneyService.calculateLineTotal(
                BigDecimal.valueOf(itemReq.quantityOrdered()), itemReq.unitPrice());
            total = total.add(lineTotal);

            PoItem poItem = new PoItem();
            poItem.setPurchaseOrder(savedPo);
            poItem.setRequisitionItem(prItem);
            poItem.setQuantityOrdered(itemReq.quantityOrdered());
            poItem.setUnitPrice(itemReq.unitPrice());
            poItem.setLineTotal(lineTotal);
            poItem.setQuantityReceived(0);
            poItemRepository.save(poItem);
            savedPo.getItems().add(poItem);
        }

        savedPo.setTotalAmount(moneyService.roundMoney(total));
        pr.setStatus(PrStatus.PO_CREATED);
        prRepository.save(pr);

        recordHistory(savedPo, null, PoStatus.CREATED, "Purchase Order created.", actor);

        notificationService.notify(pr.getRequester().getUserId(),
            "Purchase Order " + savedPo.getPoNumber() + " has been created for your requisition "
                + pr.getPrNumber() + ".", AppConstants.NOTIF_PO_CREATED, savedPo.getPoId());

        return toResponse(poRepository.findById(savedPo.getPoId()).orElseThrow());
    }

    @Transactional(readOnly = true)
    public Page<PurchaseOrderResponse> listMy(User actor, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by("createdAt").descending());
        return poRepository.findByPurchaseRequisition_Requester_UserId(actor.getUserId(), pageable)
            .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<PurchaseOrderResponse> listTracking(int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by("expectedDeliveryDate").ascending());
        return poRepository.findByStatusIn(
            List.of(PoStatus.CREATED, PoStatus.SENT_TO_SUPPLIER, PoStatus.ACKNOWLEDGED,
                    PoStatus.PARTIALLY_RECEIVED), pageable)
            .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<PurchaseOrderResponse> list(PoStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by("createdAt").descending());
        if (status != null) {
            return poRepository.findByStatus(status, pageable).map(this::toResponse);
        }
        return poRepository.findAll(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public PurchaseOrderResponse getById(Long poId, User actor) {
        PurchaseOrder po = findById(poId);
        boolean privileged = actor.hasRole(AppConstants.ROLE_ADMIN)
            || actor.hasRole(AppConstants.ROLE_PROCUREMENT)
            || actor.hasRole(AppConstants.ROLE_FINANCE);
        boolean requester = po.getPurchaseRequisition().getRequester().getUserId().equals(actor.getUserId());
        if (!privileged && !requester) {
            throw new ForbiddenException("Access denied. You can only view purchase orders for your requisitions.");
        }
        return toResponse(po);
    }

    @Transactional(readOnly = true)
    public List<PoStatusHistoryResponse> getHistory(Long poId) {
        findById(poId);
        return historyRepository.findByPurchaseOrder_PoIdOrderByCreatedAtDesc(poId)
            .stream().map(this::toHistoryResponse).toList();
    }

    @Transactional
    public PurchaseOrderResponse updateDraft(Long poId, CreatePurchaseOrderRequest req, User actor) {
        PurchaseOrder po = findById(poId);
        if (po.getStatus() != PoStatus.CREATED) {
            throw new BusinessException("CANNOT_EDIT_PO",
                "Only a PO with status CREATED can be edited. Current status: " + po.getStatus());
        }
        if (req.paymentTerms() != null) po.setPaymentTerms(req.paymentTerms());
        if (req.deliveryAddress() != null) po.setDeliveryAddress(req.deliveryAddress());
        if (req.expectedDeliveryDate() != null) po.setExpectedDeliveryDate(req.expectedDeliveryDate());
        if (req.notes() != null) po.setNotes(req.notes());
        return toResponse(poRepository.save(po));
    }

    @Transactional
    public PurchaseOrderResponse send(Long poId, User actor) {
        PurchaseOrder po = findById(poId);
        requireStatus(po, PoStatus.CREATED, "send");
        po.setStatus(PoStatus.SENT_TO_SUPPLIER);
        po.setSentAt(LocalDateTime.now());
        PurchaseOrder saved = poRepository.save(po);
        recordHistory(saved, PoStatus.CREATED, PoStatus.SENT_TO_SUPPLIER, "PO sent to supplier.", actor);
        return toResponse(saved);
    }

    @Transactional
    public PurchaseOrderResponse acknowledge(Long poId, User actor) {
        PurchaseOrder po = findById(poId);
        requireStatus(po, PoStatus.SENT_TO_SUPPLIER, "acknowledge");
        po.setStatus(PoStatus.ACKNOWLEDGED);
        po.setAcknowledgedAt(LocalDateTime.now());
        PurchaseOrder saved = poRepository.save(po);
        recordHistory(saved, PoStatus.SENT_TO_SUPPLIER, PoStatus.ACKNOWLEDGED,
            "PO acknowledged by supplier.", actor);
        return toResponse(saved);
    }

    @Transactional
    public PurchaseOrderResponse close(Long poId, User actor) {
        PurchaseOrder po = findById(poId);
        if (po.getStatus() != PoStatus.RECEIVED && po.getStatus() != PoStatus.PARTIALLY_RECEIVED) {
            throw new BusinessException("INVALID_PO_STATUS",
                "Can only close a PO with status RECEIVED or PARTIALLY_RECEIVED. Current: " + po.getStatus());
        }
        PoStatus prev = po.getStatus();
        po.setStatus(PoStatus.CLOSED);
        po.setClosedAt(LocalDateTime.now());
        PurchaseOrder saved = poRepository.save(po);
        recordHistory(saved, prev, PoStatus.CLOSED, "PO closed.", actor);
        return toResponse(saved);
    }

    /** Dispatches PATCH /{poId}/status with action = send | acknowledge | close. */
    @Transactional
    public PurchaseOrderResponse changeStatus(Long poId, String action, User actor) {
        if (action == null) {
            throw new BusinessException("MISSING_ACTION", "Query parameter 'action' is required (send|acknowledge|close).");
        }
        return switch (action.trim().toLowerCase()) {
            case "send" -> send(poId, actor);
            case "acknowledge" -> acknowledge(poId, actor);
            case "close" -> close(poId, actor);
            default -> throw new BusinessException("INVALID_ACTION",
                "Unsupported action '" + action + "'. Allowed: send, acknowledge, close.");
        };
    }

    @Transactional
    public PurchaseOrderResponse cancel(Long poId, CancelPoRequest req, User actor) {
        PurchaseOrder po = findById(poId);
        if (po.getStatus() == PoStatus.CANCELLED || po.getStatus() == PoStatus.CLOSED
                || po.getStatus() == PoStatus.RECEIVED) {
            throw new BusinessException("CANNOT_CANCEL_PO",
                "Cannot cancel a PO with status: " + po.getStatus());
        }
        PoStatus prev = po.getStatus();
        po.setStatus(PoStatus.CANCELLED);
        po.setCancelReason(req.reason());
        PurchaseOrder saved = poRepository.save(po);
        recordHistory(saved, prev, PoStatus.CANCELLED, "PO cancelled: " + req.reason(), actor);

        // A cancellation before any receipt reopens the requisition for a new PO
        boolean receivedAnything = !goodsReceiptRepository.findByPurchaseOrder_PoId(poId).isEmpty();
        if (!receivedAnything) {
            PurchaseRequisition pr = po.getPurchaseRequisition();
            pr.setStatus(PrStatus.APPROVED);
            prRepository.save(pr);
        }
        return toResponse(saved);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    public PurchaseOrder findById(Long poId) {
        return poRepository.findById(poId)
            .orElseThrow(() -> new ResourceNotFoundException("PurchaseOrder", poId));
    }

    private void requireStatus(PurchaseOrder po, PoStatus required, String action) {
        if (po.getStatus() != required) {
            throw new BusinessException("INVALID_PO_STATUS",
                "Cannot " + action + " a PO with status: " + po.getStatus() + ". Expected: " + required);
        }
    }

    private void recordHistory(PurchaseOrder po, PoStatus from, PoStatus to, String remark, User actor) {
        PoStatusHistory h = new PoStatusHistory();
        h.setPurchaseOrder(po);
        h.setFromStatus(from);
        h.setToStatus(to);
        h.setRemarks(remark.length() > 300 ? remark.substring(0, 300) : remark);
        h.setChangedBy(actor);
        historyRepository.save(h);
    }

    // ── Response mapping ──────────────────────────────────────────────────────

    public PurchaseOrderResponse toResponse(PurchaseOrder po) {
        SupplierSummary supplierSummary = new SupplierSummary(
            po.getSupplier().getSupplierId(), po.getSupplier().getName(), po.getSupplier().getStatus());
        UserSummary createdBySummary = new UserSummary(
            po.getCreatedBy().getUserId(), po.getCreatedBy().getFullName(), po.getCreatedBy().getEmail());

        List<PoItemResponse> items = po.getItems() == null ? Collections.emptyList() :
            po.getItems().stream().map(this::toItemResponse).toList();

        List<PoStatusHistoryResponse> history = historyRepository
            .findByPurchaseOrder_PoIdOrderByCreatedAtDesc(po.getPoId())
            .stream().map(this::toHistoryResponse).toList();

        return new PurchaseOrderResponse(
            po.getPoId(), po.getPoNumber(),
            po.getPurchaseRequisition().getPrId(), po.getPurchaseRequisition().getPrNumber(),
            supplierSummary, createdBySummary, po.getStatus(),
            po.getOrderDate(), po.getExpectedDeliveryDate(),
            po.getTotalAmount(), po.getPaymentTerms(), po.getDeliveryAddress(), po.getNotes(),
            po.getSentAt(), po.getAcknowledgedAt(), po.getClosedAt(), po.getCancelReason(),
            po.getCreatedAt(), po.getUpdatedAt(), items, history
        );
    }

    private PoItemResponse toItemResponse(PoItem i) {
        RequisitionItem prItem = i.getRequisitionItem();
        Long prItemId = prItem != null ? prItem.getPrItemId() : null;
        String description = prItem != null ? prItem.getItemDescription() : null;
        String unit = prItem != null && prItem.getItem() != null ? prItem.getItem().getUnit() : null;
        return new PoItemResponse(i.getPoItemId(), prItemId, description,
            i.getQuantityOrdered(), unit, i.getUnitPrice(), i.getLineTotal(),
            i.getQuantityReceived(), i.getCreatedAt());
    }

    private PoStatusHistoryResponse toHistoryResponse(PoStatusHistory h) {
        UserSummary changedBy = h.getChangedBy() == null ? null :
            new UserSummary(h.getChangedBy().getUserId(), h.getChangedBy().getFullName(),
                h.getChangedBy().getEmail());
        return new PoStatusHistoryResponse(
            h.getHistoryId(), h.getFromStatus(), h.getToStatus(),
            h.getRemarks(), changedBy, h.getCreatedAt());
    }

}
