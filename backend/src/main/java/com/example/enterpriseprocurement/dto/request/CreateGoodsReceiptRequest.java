package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

public record CreateGoodsReceiptRequest(
    @NotNull LocalDate receivedDate,
    @Size(max = 50) String deliveryNoteNo,
    @Size(max = 300) String remarks,
    @NotEmpty @Valid List<GoodsReceiptItemRequest> items
) {
    public record GoodsReceiptItemRequest(
        @NotNull Long poItemId,
        @NotNull @Positive Integer quantityReceived
    ) {}
}
