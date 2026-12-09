package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.PurchaseOrder;
import com.example.enterpriseprocurement.enums.PoStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {
    Optional<PurchaseOrder> findByPoNumber(String poNumber);

    // Mirrors the filtered unique index ux_po_active_per_pr
    boolean existsByPurchaseRequisition_PrIdAndStatusNot(Long prId, PoStatus status);

    Optional<PurchaseOrder> findByPurchaseRequisition_PrIdAndStatusNot(Long prId, PoStatus status);

    /** POs for the current user's own requisitions (spec: GET /api/purchase-orders/my). */
    Page<PurchaseOrder> findByPurchaseRequisition_Requester_UserId(Long userId, Pageable pageable);

    long countByPurchaseRequisition_Requester_UserIdAndStatusIn(Long userId, Collection<PoStatus> statuses);

    Page<PurchaseOrder> findByStatus(PoStatus status, Pageable pageable);

    Page<PurchaseOrder> findByStatusIn(Collection<PoStatus> statuses, Pageable pageable);

    long countByStatus(PoStatus status);

    @Query("SELECT COUNT(po) FROM PurchaseOrder po WHERE po.status IN :openStatuses " +
           "AND po.expectedDeliveryDate < :today")
    long countLatePos(@Param("openStatuses") List<PoStatus> openStatuses, @Param("today") LocalDate today);

    @Query("SELECT COALESCE(SUM(po.totalAmount), 0) FROM PurchaseOrder po WHERE po.status <> com.example.enterpriseprocurement.enums.PoStatus.CANCELLED")
    BigDecimal sumCommittedSpend();

    @Query("SELECT COALESCE(SUM(poi.quantityReceived * poi.unitPrice), 0) FROM PoItem poi " +
           "WHERE poi.purchaseOrder.status <> com.example.enterpriseprocurement.enums.PoStatus.CANCELLED")
    BigDecimal sumReceivedValue();
}
