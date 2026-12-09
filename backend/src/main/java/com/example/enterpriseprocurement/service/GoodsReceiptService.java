package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.dto.request.CreateGoodsReceiptRequest;
import com.example.enterpriseprocurement.dto.response.*;
import com.example.enterpriseprocurement.entity.*;
import com.example.enterpriseprocurement.enums.PoStatus;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;

/**
 * Records goods receipts against purchase orders. Quantities are whole units
 * (the schema stores INT), and a line can never receive more than was ordered.
 */
@Service
public class GoodsReceiptService {

    private final GoodsReceiptRepository grRepository;
    private final GoodsReceiptItemRepository grItemRepository;
    private final PurchaseOrderRepository poRepository;
    private final PoItemRepository poItemRepository;
    private final DocumentNumberService documentNumberService;

    public GoodsReceiptService(
        GoodsReceiptRepository grRepository,
        GoodsReceiptItemRepository grItemRepository,
        PurchaseOrderRepository poRepository,
        PoItemRepository poItemRepository,
        DocumentNumberService documentNumberService
    ) {
        this.grRepository = grRepository;
        this.grItemRepository = grItemRepository;
        this.poRepository = poRepository;
        this.poItemRepository = poItemRepository;
        this.documentNumberService = documentNumberService;
    }

    @Transactional
    public GoodsReceiptResponse create(Long poId, CreateGoodsReceiptRequest req, User actor) {
        PurchaseOrder po = poRepository.findById(poId)
            .orElseThrow(() -> new ResourceNotFoundException("PurchaseOrder", poId));

        if (po.getStatus() == PoStatus.CANCELLED || po.getStatus() == PoStatus.CLOSED) {
            throw new BusinessException("PO_NOT_RECEIVABLE",
                "Cannot receive goods for a PO with status: " + po.getStatus());
        }

        GoodsReceipt gr = new GoodsReceipt();
        gr.setReceiptNumber(documentNumberService.nextGrNumber());
        gr.setPurchaseOrder(po);
        gr.setReceivedDate(req.receivedDate());
        gr.setReceivedBy(actor);
        gr.setDeliveryNoteNo(req.deliveryNoteNo());
        gr.setRemarks(req.remarks());

        GoodsReceipt savedGr = grRepository.save(gr);

        for (CreateGoodsReceiptRequest.GoodsReceiptItemRequest itemReq : req.items()) {
            // Pessimistic lock prevents concurrent over-receipt
            PoItem poItem = poItemRepository.findByIdWithLock(itemReq.poItemId())
                .orElseThrow(() -> new ResourceNotFoundException("PoItem", itemReq.poItemId()));

            if (!poItem.getPurchaseOrder().getPoId().equals(poId)) {
                throw new BusinessException("ITEM_NOT_IN_PO",
                    "PoItem " + itemReq.poItemId() + " does not belong to PO " + po.getPoNumber());
            }

            int newReceived = poItem.getQuantityReceived() + itemReq.quantityReceived();
            if (newReceived > poItem.getQuantityOrdered()) {
                throw new BusinessException("OVER_RECEIPT",
                    "Quantity received (" + newReceived + ") would exceed quantity ordered (" +
                    poItem.getQuantityOrdered() + ") for PO line " + poItem.getPoItemId());
            }

            poItem.setQuantityReceived(newReceived);
            poItemRepository.save(poItem);

            GoodsReceiptItem grItem = new GoodsReceiptItem();
            grItem.setGoodsReceipt(savedGr);
            grItem.setPoItem(poItem);
            grItem.setQuantityReceived(itemReq.quantityReceived());
            grItemRepository.save(grItem);
            savedGr.getItems().add(grItem);
        }

        updatePoStatus(po);

        return toResponse(grRepository.findById(savedGr.getReceiptId()).orElseThrow());
    }

    @Transactional(readOnly = true)
    public List<GoodsReceiptResponse> listForPo(Long poId) {
        poRepository.findById(poId).orElseThrow(() -> new ResourceNotFoundException("PurchaseOrder", poId));
        return grRepository.findByPurchaseOrder_PoId(poId).stream()
            .map(this::toResponse).toList();
    }

    /** Receipt dashboard listing: all receipts with optional PO / supplier / date filters. */
    @Transactional(readOnly = true)
    public Page<GoodsReceiptResponse> listAll(Long poId, Long supplierId, LocalDate from, LocalDate to,
                                              int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by("receivedDate").descending().and(Sort.by("receiptId").descending()));
        return grRepository.search(poId, supplierId, from, to, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public GoodsReceiptResponse getById(Long grId) {
        return toResponse(grRepository.findById(grId)
            .orElseThrow(() -> new ResourceNotFoundException("GoodsReceipt", grId)));
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private void updatePoStatus(PurchaseOrder po) {
        List<PoItem> items = poItemRepository.findByPurchaseOrder_PoId(po.getPoId());
        if (items.isEmpty()) return;

        boolean allReceived = items.stream()
            .allMatch(i -> i.getQuantityReceived() >= i.getQuantityOrdered());
        boolean anyReceived = items.stream()
            .anyMatch(i -> i.getQuantityReceived() > 0);

        if (allReceived) {
            po.setStatus(PoStatus.RECEIVED);
        } else if (anyReceived) {
            po.setStatus(PoStatus.PARTIALLY_RECEIVED);
        }
        poRepository.save(po);
    }

    // ── Mapping ───────────────────────────────────────────────────────────────

    private GoodsReceiptResponse toResponse(GoodsReceipt gr) {
        UserSummary receivedBy = new UserSummary(
            gr.getReceivedBy().getUserId(),
            gr.getReceivedBy().getFullName(),
            gr.getReceivedBy().getEmail());
        List<GoodsReceiptItemResponse> items = gr.getItems() == null ? Collections.emptyList() :
            gr.getItems().stream().map(this::toItemResponse).toList();
        return new GoodsReceiptResponse(
            gr.getReceiptId(), gr.getReceiptNumber(),
            gr.getPurchaseOrder().getPoId(), gr.getPurchaseOrder().getPoNumber(),
            gr.getReceivedDate(), receivedBy, gr.getDeliveryNoteNo(), gr.getRemarks(),
            gr.getCreatedAt(), items);
    }

    private GoodsReceiptItemResponse toItemResponse(GoodsReceiptItem i) {
        return new GoodsReceiptItemResponse(
            i.getId(), i.getPoItem().getPoItemId(), i.getQuantityReceived(), i.getCreatedAt());
    }
}
