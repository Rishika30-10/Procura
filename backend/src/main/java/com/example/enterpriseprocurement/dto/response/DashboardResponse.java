package com.example.enterpriseprocurement.dto.response;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Headline dashboard numbers, mapped from dbo.vw_dashboard_summary.
 * {@code raw} keeps the full view row for clients that want every column.
 */
public record DashboardResponse(
    Long draftRequisitions,
    Long requisitionsInApproval,
    Long approvedAwaitingPo,
    Long rejectedRequisitions,
    Long pendingApprovals,
    Long overdueApprovals,
    Long openPurchaseOrders,
    Long latePurchaseOrders,
    Long totalCommittedSpend,
    BigDecimal committedSpend,
    Long activeSuppliers,
    Map<String, Object> raw
) {}
