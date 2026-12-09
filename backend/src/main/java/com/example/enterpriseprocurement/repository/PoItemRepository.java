package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.PoItem;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface PoItemRepository extends JpaRepository<PoItem, Long> {
    List<PoItem> findByPurchaseOrder_PoId(Long poId);

    Optional<PoItem> findByPoItemIdAndPurchaseOrder_PoId(Long poItemId, Long poId);

    // Pessimistic lock for concurrent receipt protection
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT pi FROM PoItem pi WHERE pi.poItemId = :id")
    Optional<PoItem> findByIdWithLock(@Param("id") Long id);

    boolean existsByRequisitionItem_PrItemIdAndPurchaseOrder_PoId(Long prItemId, Long poId);
}
