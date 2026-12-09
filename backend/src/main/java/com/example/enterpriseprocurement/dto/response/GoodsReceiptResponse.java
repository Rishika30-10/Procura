package com.example.enterpriseprocurement.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record GoodsReceiptResponse(
    Long receiptId,
    String receiptNumber,
    Long poId,
    String poNumber,
    LocalDate receivedDate,
    UserSummary receivedBy,
    String deliveryNoteNo,
    String remarks,
    LocalDateTime createdAt,
    List<GoodsReceiptItemResponse> items
) {}
