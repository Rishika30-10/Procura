package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.dto.response.DashboardResponse;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.enums.PoStatus;
import com.example.enterpriseprocurement.enums.PrStatus;
import com.example.enterpriseprocurement.repository.PurchaseOrderRepository;
import com.example.enterpriseprocurement.repository.PurchaseRequisitionRepository;
import com.example.enterpriseprocurement.repository.report.ReportJdbcRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Dashboard KPIs from dbo.vw_dashboard_summary. A user without a privileged role
 * only sees numbers scoped to their own requisitions.
 */
@Service
public class DashboardService {

    private final ReportJdbcRepository reportRepo;
    private final PurchaseRequisitionRepository prRepository;
    private final PurchaseOrderRepository poRepository;

    public DashboardService(
        ReportJdbcRepository reportRepo,
        PurchaseRequisitionRepository prRepository,
        PurchaseOrderRepository poRepository
    ) {
        this.reportRepo = reportRepo;
        this.prRepository = prRepository;
        this.poRepository = poRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(User actor) {
        if (!isPrivileged(actor)) {
            return personalDashboard(actor);
        }
        Map<String, Object> raw = reportRepo.getDashboardSummary();
        return new DashboardResponse(
            toLong(raw.get("draft_requisitions")),
            toLong(raw.get("requisitions_in_approval")),
            toLong(raw.get("approved_awaiting_po")),
            toLong(raw.get("rejected_requisitions")),
            toLong(raw.get("pending_approvals")),
            toLong(raw.get("overdue_approvals")),
            toLong(raw.get("open_pos")),
            toLong(raw.get("late_pos")),
            toLong(raw.get("total_committed_spend")),
            toBigDecimal(raw.get("total_committed_spend")),
            toLong(raw.get("active_suppliers")),
            raw
        );
    }

    private boolean isPrivileged(User actor) {
        return actor.hasRole(AppConstants.ROLE_ADMIN)
            || actor.hasRole(AppConstants.ROLE_PROCUREMENT)
            || actor.hasRole(AppConstants.ROLE_FINANCE)
            || actor.hasRole(AppConstants.ROLE_MANAGER)
            || actor.hasRole(AppConstants.ROLE_DEPT_HEAD);
    }

    /** Requester-scoped view: only their own requisition and PO counts. */
    private DashboardResponse personalDashboard(User actor) {
        Long userId = actor.getUserId();
        long openPos = poRepository.countByPurchaseRequisition_Requester_UserIdAndStatusIn(userId,
            List.of(PoStatus.CREATED, PoStatus.SENT_TO_SUPPLIER, PoStatus.ACKNOWLEDGED,
                    PoStatus.PARTIALLY_RECEIVED));
        return new DashboardResponse(
            prRepository.countByRequester_UserIdAndStatus(userId, PrStatus.DRAFT),
            prRepository.countByRequester_UserIdAndStatus(userId, PrStatus.IN_APPROVAL),
            prRepository.countByRequester_UserIdAndStatus(userId, PrStatus.APPROVED),
            prRepository.countByRequester_UserIdAndStatus(userId, PrStatus.REJECTED),
            0L, 0L, openPos, 0L, 0L, BigDecimal.ZERO, 0L,
            Map.of("scope", "personal")
        );
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private Long toLong(Object val) {
        if (val == null) return 0L;
        if (val instanceof Number n) return n.longValue();
        return 0L;
    }

    private BigDecimal toBigDecimal(Object val) {
        if (val == null) return BigDecimal.ZERO;
        if (val instanceof BigDecimal bd) return bd;
        if (val instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        return BigDecimal.ZERO;
    }
}
