package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.RequisitionItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RequisitionItemRepository extends JpaRepository<RequisitionItem, Long> {
    List<RequisitionItem> findByPurchaseRequisition_PrId(Long prId);
    Optional<RequisitionItem> findByPrItemIdAndPurchaseRequisition_PrId(Long prItemId, Long prId);
}
