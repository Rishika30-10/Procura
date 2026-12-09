package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.GoodsReceiptItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface GoodsReceiptItemRepository extends JpaRepository<GoodsReceiptItem, Long> {
    List<GoodsReceiptItem> findByGoodsReceipt_ReceiptId(Long receiptId);
}
