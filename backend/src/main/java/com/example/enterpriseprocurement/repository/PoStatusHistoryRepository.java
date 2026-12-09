package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.PoStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PoStatusHistoryRepository extends JpaRepository<PoStatusHistory, Long> {
    List<PoStatusHistory> findByPurchaseOrder_PoIdOrderByCreatedAtDesc(Long poId);
}
