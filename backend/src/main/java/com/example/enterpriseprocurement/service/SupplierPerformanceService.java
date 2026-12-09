package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.dto.request.CreatePerformanceRequest;
import com.example.enterpriseprocurement.dto.response.SupplierPerformanceResponse;
import com.example.enterpriseprocurement.entity.GoodsReceipt;
import com.example.enterpriseprocurement.entity.PurchaseOrder;
import com.example.enterpriseprocurement.entity.Supplier;
import com.example.enterpriseprocurement.entity.SupplierPerformance;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.repository.GoodsReceiptRepository;
import com.example.enterpriseprocurement.repository.PurchaseOrderRepository;
import com.example.enterpriseprocurement.repository.SupplierPerformanceRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Supplier performance evaluations. When a PO is supplied the delivery delay is
 * computed from its expected delivery date versus the last goods receipt.
 */
@Service
public class SupplierPerformanceService {

    private final SupplierPerformanceRepository performanceRepository;
    private final SupplierService supplierService;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final GoodsReceiptRepository goodsReceiptRepository;

    public SupplierPerformanceService(
        SupplierPerformanceRepository performanceRepository,
        SupplierService supplierService,
        PurchaseOrderRepository purchaseOrderRepository,
        GoodsReceiptRepository goodsReceiptRepository
    ) {
        this.performanceRepository = performanceRepository;
        this.supplierService = supplierService;
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.goodsReceiptRepository = goodsReceiptRepository;
    }

    @Transactional
    public SupplierPerformanceResponse create(Long supplierId, CreatePerformanceRequest req, User evaluator) {
        Supplier supplier = supplierService.findById(supplierId);

        PurchaseOrder po = null;
        if (req.poId() != null) {
            po = purchaseOrderRepository.findById(req.poId())
                .orElseThrow(() -> new ResourceNotFoundException("PurchaseOrder", req.poId()));
            if (!po.getSupplier().getSupplierId().equals(supplierId)) {
                throw new BusinessException("PO_NOT_FOR_SUPPLIER",
                    "Purchase order " + po.getPoNumber() + " was not placed with this supplier.");
            }
            if (performanceRepository.existsBySupplier_SupplierIdAndPurchaseOrder_PoId(supplierId, po.getPoId())) {
                throw new BusinessException("PERFORMANCE_ALREADY_RECORDED",
                    "A performance review already exists for PO " + po.getPoNumber() + ".");
            }
        }

        Integer delayDays = req.deliveryDelayDays();
        Boolean onTime = req.onTime();
        if (po != null && po.getExpectedDeliveryDate() != null) {
            LocalDate deliveredOn = goodsReceiptRepository.findByPurchaseOrder_PoId(po.getPoId())
                .stream()
                .map(GoodsReceipt::getReceivedDate)
                .max(LocalDate::compareTo)
                .orElse(LocalDate.now());
            long delay = ChronoUnit.DAYS.between(po.getExpectedDeliveryDate(), deliveredOn);
            delayDays = (int) Math.max(delay, 0);
            onTime = delay <= 0;
        }

        SupplierPerformance perf = new SupplierPerformance();
        perf.setSupplier(supplier);
        perf.setPurchaseOrder(po);
        perf.setOnTime(Boolean.TRUE.equals(onTime));
        perf.setDeliveryDelayDays(delayDays);
        perf.setQualityScore(req.qualityScore());
        perf.setComplianceScore(req.complianceScore());
        perf.setRemarks(req.remarks());
        perf.setReviewDate(req.reviewDate() != null ? req.reviewDate() : LocalDate.now());

        SupplierPerformance saved = performanceRepository.save(perf);

        BigDecimal avg = performanceRepository.findAverageScore(supplierId);
        if (avg != null) {
            supplier.setRating(avg.setScale(2, RoundingMode.HALF_UP));
        }

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public Page<SupplierPerformanceResponse> list(Long supplierId, int page, int size) {
        supplierService.findById(supplierId);
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by("reviewDate").descending());
        return performanceRepository.findBySupplier_SupplierId(supplierId, pageable).map(this::toResponse);
    }

    // ── Mapping ───────────────────────────────────────────────────────────────

    private SupplierPerformanceResponse toResponse(SupplierPerformance p) {
        Long poId = p.getPurchaseOrder() != null ? p.getPurchaseOrder().getPoId() : null;
        return new SupplierPerformanceResponse(
            p.getId(), p.getSupplier().getSupplierId(), poId, p.getOnTime(),
            p.getDeliveryDelayDays(), p.getQualityScore(), p.getComplianceScore(),
            p.getRemarks(), p.getReviewDate(), p.getCreatedAt()
        );
    }
}
