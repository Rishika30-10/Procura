package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.GoodsReceipt;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface GoodsReceiptRepository extends JpaRepository<GoodsReceipt, Long> {
    List<GoodsReceipt> findByPurchaseOrder_PoId(Long poId);
    Optional<GoodsReceipt> findByReceiptIdAndPurchaseOrder_PoId(Long receiptId, Long poId);
    Optional<GoodsReceipt> findByReceiptNumber(String receiptNumber);

    /** All receipts, optionally filtered by PO, supplier and received-date range. */
    @Query("""
        SELECT g FROM GoodsReceipt g
        WHERE (:poId IS NULL OR g.purchaseOrder.poId = :poId)
          AND (:supplierId IS NULL OR g.purchaseOrder.supplier.supplierId = :supplierId)
          AND (:from IS NULL OR g.receivedDate >= :from)
          AND (:to IS NULL OR g.receivedDate <= :to)
        """)
    Page<GoodsReceipt> search(@Param("poId") Long poId,
                              @Param("supplierId") Long supplierId,
                              @Param("from") LocalDate from,
                              @Param("to") LocalDate to,
                              Pageable pageable);
}
