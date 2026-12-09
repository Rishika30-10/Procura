package com.example.enterpriseprocurement.dto.response;

import java.time.LocalDateTime;

public record GoodsReceiptItemResponse(
    Long grItemId,
    Long poItemId,
    Integer quantityReceived,
    LocalDateTime createdAt
) {}
