package com.example.enterpriseprocurement.dto.response;

import com.example.enterpriseprocurement.enums.PoStatus;

import java.time.LocalDateTime;

public record PoStatusHistoryResponse(
    Long historyId,
    PoStatus fromStatus,
    PoStatus toStatus,
    String remarks,
    UserSummary changedBy,
    LocalDateTime createdAt
) {}
