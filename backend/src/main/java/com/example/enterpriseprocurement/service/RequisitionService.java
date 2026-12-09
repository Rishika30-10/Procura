package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.dto.request.AddRequisitionItemRequest;
import com.example.enterpriseprocurement.dto.request.CreateRequisitionRequest;
import com.example.enterpriseprocurement.dto.response.*;
import com.example.enterpriseprocurement.entity.*;
import com.example.enterpriseprocurement.enums.Priority;
import com.example.enterpriseprocurement.enums.PrStatus;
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
import java.util.Collections;
import java.util.List;

/**
 * Core requisition business logic: creation, item management, submission, cancellation.
 */
@Service
public class RequisitionService {

    private final PurchaseRequisitionRepository prRepository;
    private final RequisitionItemRepository itemRepository;
    private final ItemRepository masterItemRepository;
    private final ApprovalStepRepository approvalStepRepository;
    private final WorkflowService workflowService;
    private final MoneyCalculationService moneyService;
    private final DocumentNumberService documentNumberService;

    public RequisitionService(
        PurchaseRequisitionRepository prRepository,
        RequisitionItemRepository itemRepository,
        ItemRepository masterItemRepository,
        ApprovalStepRepository approvalStepRepository,
        WorkflowService workflowService,
        MoneyCalculationService moneyService,
        DocumentNumberService documentNumberService
    ) {
        this.prRepository = prRepository;
        this.itemRepository = itemRepository;
        this.masterItemRepository = masterItemRepository;
        this.approvalStepRepository = approvalStepRepository;
        this.workflowService = workflowService;
        this.moneyService = moneyService;
        this.documentNumberService = documentNumberService;
    }

    @Transactional
    public RequisitionResponse create(CreateRequisitionRequest req, User requester) {
        if (requester.getDepartment() == null) {
            throw new BusinessException("NO_DEPARTMENT",
                "Your account is not assigned to a department, so a requisition cannot be raised.");
        }

        PurchaseRequisition pr = new PurchaseRequisition();
        pr.setPrNumber(documentNumberService.nextPrNumber());
        pr.setTitle(req.title());
        pr.setJustification(req.justification());
        pr.setPriority(req.priority() != null ? req.priority() : Priority.MEDIUM);
        pr.setRequiredByDate(req.requiredByDate());
        pr.setStatus(PrStatus.DRAFT);
        pr.setRequester(requester);
        pr.setDepartment(requester.getDepartment());
        pr.setTotalAmount(BigDecimal.ZERO);
        pr.setCurrentLevel(0);

        PurchaseRequisition saved = prRepository.save(pr);

        if (req.items() != null && !req.items().isEmpty()) {
            for (CreateRequisitionRequest.RequisitionItemRequest itemReq : req.items()) {
                addItemInternal(saved, itemReq.itemId(), itemReq.itemDescription(),
                    itemReq.quantity(), itemReq.estimatedUnitPrice());
            }
            recalculateTotal(saved);
        }

        return toResponse(prRepository.findById(saved.getPrId()).orElseThrow());
    }

    @Transactional(readOnly = true)
    public Page<RequisitionResponse> listMine(User requester, PrStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by("createdAt").descending());
        Page<PurchaseRequisition> result = status == null
            ? prRepository.findByRequester_UserId(requester.getUserId(), pageable)
            : prRepository.findByRequester_UserIdAndStatus(requester.getUserId(), status, pageable);
        return result.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<RequisitionResponse> listAll(PrStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by("createdAt").descending());
        if (status != null) {
            return prRepository.findByStatus(status, pageable).map(this::toResponse);
        }
        return prRepository.findAll(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<RequisitionResponse> listByDepartment(User actor, int page, int size) {
        Long departmentId = actor.getDepartment() == null ? null : actor.getDepartment().getDepartmentId();
        if (departmentId == null) {
            throw new BusinessException("NO_DEPARTMENT", "Your account is not assigned to a department.");
        }
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by("createdAt").descending());
        return prRepository.findByDepartment_DepartmentId(departmentId, pageable).map(this::toResponse);
    }

    /** Requisitions raised by the manager's direct reports. */
    @Transactional(readOnly = true)
    public Page<RequisitionResponse> listTeam(User manager, PrStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by("createdAt").descending());
        Page<PurchaseRequisition> result = status == null
            ? prRepository.findByRequester_Manager_UserId(manager.getUserId(), pageable)
            : prRepository.findByRequester_Manager_UserIdAndStatus(manager.getUserId(), status, pageable);
        return result.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<RequisitionResponse> listApproved(int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by("updatedAt").descending());
        return prRepository.findByStatus(PrStatus.APPROVED, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public RequisitionResponse getById(Long prId, User actor) {
        PurchaseRequisition pr = findById(prId);
        requireViewAccess(pr, actor);
        return toResponse(pr);
    }

    @Transactional
    public RequisitionResponse update(Long prId, CreateRequisitionRequest req, User actor) {
        PurchaseRequisition pr = findById(prId);
        requireOwnerAndDraft(pr, actor);
        pr.setTitle(req.title());
        pr.setJustification(req.justification());
        if (req.priority() != null) pr.setPriority(req.priority());
        pr.setRequiredByDate(req.requiredByDate());
        return toResponse(prRepository.save(pr));
    }

    @Transactional
    public RequisitionResponse addItem(Long prId, AddRequisitionItemRequest req, User actor) {
        PurchaseRequisition pr = findById(prId);
        requireOwnerAndDraft(pr, actor);
        addItemInternal(pr, req.itemId(), req.itemDescription(), req.quantity(), req.estimatedUnitPrice());
        recalculateTotal(pr);
        return toResponse(prRepository.findById(prId).orElseThrow());
    }

    @Transactional
    public RequisitionResponse removeItem(Long prId, Long prItemId, User actor) {
        PurchaseRequisition pr = findById(prId);
        requireOwnerAndDraft(pr, actor);
        RequisitionItem item = itemRepository.findById(prItemId)
            .orElseThrow(() -> new ResourceNotFoundException("RequisitionItem", prItemId));
        if (!item.getPurchaseRequisition().getPrId().equals(prId)) {
            throw new BusinessException("ITEM_NOT_IN_PR", "Item does not belong to this requisition.");
        }
        itemRepository.delete(item);
        recalculateTotal(pr);
        return toResponse(prRepository.findById(prId).orElseThrow());
    }

    @Transactional
    public RequisitionResponse submit(Long prId, User actor) {
        PurchaseRequisition pr = findById(prId);
        requireOwnerAndDraft(pr, actor);

        List<RequisitionItem> items = itemRepository.findByPurchaseRequisition_PrId(prId);
        if (items.isEmpty()) {
            throw new BusinessException("PR_NO_ITEMS", "Cannot submit a requisition with no items.");
        }
        if (pr.getTotalAmount() == null || pr.getTotalAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("PR_ZERO_AMOUNT", "Cannot submit a requisition with zero total amount.");
        }

        workflowService.initializeWorkflow(pr);
        return toResponse(prRepository.save(pr));
    }

    @Transactional
    public RequisitionResponse cancel(Long prId, User actor) {
        PurchaseRequisition pr = findById(prId);
        boolean isOwner = pr.getRequester().getUserId().equals(actor.getUserId());
        boolean isAdmin = actor.hasRole(AppConstants.ROLE_ADMIN) || actor.hasRole(AppConstants.ROLE_PROCUREMENT);
        if (!isOwner && !isAdmin) {
            throw new ForbiddenException("Only the owner or ADMIN/PROCUREMENT can cancel a requisition.");
        }
        if (pr.getStatus() == PrStatus.APPROVED || pr.getStatus() == PrStatus.PO_CREATED
                || pr.getStatus() == PrStatus.CANCELLED) {
            throw new BusinessException("PR_CANNOT_CANCEL",
                "Cannot cancel a requisition with status: " + pr.getStatus());
        }
        pr.setStatus(PrStatus.CANCELLED);
        pr.setCurrentLevel(0);
        return toResponse(prRepository.save(pr));
    }

    // ── Helpers used by other services ────────────────────────────────────────

    public PurchaseRequisition findById(Long prId) {
        return prRepository.findById(prId)
            .orElseThrow(() -> new ResourceNotFoundException("PurchaseRequisition", prId));
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private void requireOwnerAndDraft(PurchaseRequisition pr, User actor) {
        if (!pr.getRequester().getUserId().equals(actor.getUserId())) {
            throw new ForbiddenException("Only the requisition owner can modify it.");
        }
        if (pr.getStatus() != PrStatus.DRAFT) {
            throw new BusinessException("PR_NOT_DRAFT",
                "Only DRAFT requisitions can be modified. Current status: " + pr.getStatus());
        }
    }

    /** Owner, the assigned approvers, the department head, PROCUREMENT, ADMIN and FINANCE. */
    private void requireViewAccess(PurchaseRequisition pr, User actor) {
        if (pr.getRequester().getUserId().equals(actor.getUserId())) return;
        if (actor.hasRole(AppConstants.ROLE_ADMIN)
                || actor.hasRole(AppConstants.ROLE_PROCUREMENT)
                || actor.hasRole(AppConstants.ROLE_FINANCE)) return;
        if (approvalStepRepository.existsByPurchaseRequisition_PrIdAndApprover_UserId(
                pr.getPrId(), actor.getUserId())) return;
        boolean deptHead = actor.hasRole(AppConstants.ROLE_DEPT_HEAD)
            && actor.getDepartment() != null
            && pr.getDepartment() != null
            && actor.getDepartment().getDepartmentId().equals(pr.getDepartment().getDepartmentId());
        if (!deptHead) {
            throw new ForbiddenException("Access denied. You are not the owner or an approver of this requisition.");
        }
    }

    private void addItemInternal(PurchaseRequisition pr, Long masterItemId, String description,
                                 Integer quantity, BigDecimal unitPrice) {

        RequisitionItem ri = new RequisitionItem();
        ri.setPurchaseRequisition(pr);
        ri.setQuantity(quantity);
        ri.setEstimatedUnitPrice(unitPrice);
        ri.setLineTotal(moneyService.calculateLineTotal(BigDecimal.valueOf(quantity), unitPrice));

        if (masterItemId != null) {
            Item masterItem = masterItemRepository.findById(masterItemId)
                .orElseThrow(() -> new ResourceNotFoundException("Item", masterItemId));
            ri.setItem(masterItem);
            ri.setItemDescription(description != null && !description.isBlank() ? description : masterItem.getName());
        } else {
            ri.setItemDescription(description);
        }

        itemRepository.save(ri);
        // Keep the in-memory collection in sync so the create response includes the line
        pr.getItems().add(ri);
    }

    private void recalculateTotal(PurchaseRequisition pr) {
        List<RequisitionItem> items = itemRepository.findByPurchaseRequisition_PrId(pr.getPrId());
        List<BigDecimal> lineTotals = items.stream().map(RequisitionItem::getLineTotal).toList();
        pr.setTotalAmount(moneyService.sumLineTotals(lineTotals));
        prRepository.save(pr);
    }

    // ── Response mapping ──────────────────────────────────────────────────────

    public RequisitionResponse toResponse(PurchaseRequisition pr) {
        UserSummary requesterSummary = new UserSummary(
            pr.getRequester().getUserId(),
            pr.getRequester().getFullName(),
            pr.getRequester().getEmail());
        DepartmentSummary deptSummary = pr.getDepartment() == null ? null :
            new DepartmentSummary(pr.getDepartment().getDepartmentId(), pr.getDepartment().getName());

        List<RequisitionItemResponse> items = pr.getItems() == null ? Collections.emptyList() :
            pr.getItems().stream().map(this::toItemResponse).toList();

        List<ApprovalStepResponse> steps = pr.getApprovalSteps() == null ? Collections.emptyList() :
            pr.getApprovalSteps().stream().map(this::toStepResponse).toList();

        return new RequisitionResponse(
            pr.getPrId(), pr.getPrNumber(), pr.getTitle(), pr.getJustification(),
            pr.getStatus(), pr.getPriority(), requesterSummary, deptSummary,
            pr.getRequiredByDate(), pr.getTotalAmount(), pr.getCurrentLevel(),
            pr.getApprovalRule() == null ? null : pr.getApprovalRule().getRuleId(),
            pr.getCreatedAt(), pr.getUpdatedAt(), items, steps
        );
    }

    private RequisitionItemResponse toItemResponse(RequisitionItem ri) {
        Item master = ri.getItem();
        Long masterItemId = master != null ? master.getItemId() : null;
        String unit = master != null ? master.getUnit() : null;
        CategoryResponse cat = master == null || master.getCategory() == null ? null :
            new CategoryResponse(master.getCategory().getCategoryId(), master.getCategory().getName(),
                master.getCategory().getDescription(),
                master.getCategory().getParentCategory() == null ? null
                    : master.getCategory().getParentCategory().getCategoryId(),
                master.getCategory().getCreatedAt(), master.getCategory().getUpdatedAt());
        return new RequisitionItemResponse(
            ri.getPrItemId(), masterItemId, ri.getItemDescription(), ri.getQuantity(),
            unit, ri.getEstimatedUnitPrice(), ri.getLineTotal(), cat, ri.getCreatedAt());
    }

    private ApprovalStepResponse toStepResponse(ApprovalStep s) {
        UserSummary approver = new UserSummary(
            s.getApprover().getUserId(), s.getApprover().getFullName(), s.getApprover().getEmail());
        return new ApprovalStepResponse(
            s.getStepId(), s.getLevelNo(), s.getApproverRole(), approver,
            s.getStatus(), s.getComments(), s.getDueDate(), s.getActedAt(), s.isOverdue());
    }
}
