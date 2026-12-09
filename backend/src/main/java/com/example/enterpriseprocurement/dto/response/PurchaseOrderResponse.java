package com.example.enterpriseprocurement.dto.response;

import com.example.enterpriseprocurement.enums.PoStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record PurchaseOrderResponse(
    Long poId,
    String poNumber,
    Long prId,
    String prNumber,
    SupplierSummary supplier,
    UserSummary createdBy,
    PoStatus status,
    LocalDate orderDate,
    LocalDate expectedDeliveryDate,
    BigDecimal totalAmount,
    String paymentTerms,
    String deliveryAddress,
    String notes,
    LocalDateTime sentAt,
    LocalDateTime acknowledgedAt,
    LocalDateTime closedAt,
    String cancelReason,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    List<PoItemResponse> items,
    List<PoStatusHistoryResponse> statusHistory
) {}
