package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.SupplierPerformance;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;

public interface SupplierPerformanceRepository extends JpaRepository<SupplierPerformance, Long> {
    Page<SupplierPerformance> findBySupplier_SupplierId(Long supplierId, Pageable pageable);

    boolean existsBySupplier_SupplierIdAndPurchaseOrder_PoId(Long supplierId, Long poId);

    @Query("SELECT AVG((sp.qualityScore + sp.complianceScore) / 2.0) FROM SupplierPerformance sp " +
           "WHERE sp.supplier.supplierId = :supplierId")
    BigDecimal findAverageScore(@Param("supplierId") Long supplierId);
}
