package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ForbiddenException;
import com.example.enterpriseprocurement.repository.report.ReportJdbcRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Fetches report data from the SQL Server views and table-valued functions.
 * The report type is checked against a strict allowlist — no user-controlled SQL.
 */
@Service
public class ReportService {

    private final ReportJdbcRepository reportRepo;

    public ReportService(ReportJdbcRepository reportRepo) {
        this.reportRepo = reportRepo;
    }

    /**
     * FINANCE, ADMIN and PROCUREMENT may run every report. A DEPT_HEAD may only
     * see the spend report for their own department.
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getReport(String reportType, LocalDate from, LocalDate to, User actor) {
        if (!AppConstants.VALID_REPORT_TYPES.contains(reportType)) {
            throw new BusinessException("INVALID_REPORT_TYPE",
                "Unknown report type: '" + reportType + "'. Allowed: " + AppConstants.VALID_REPORT_TYPES);
        }

        boolean privileged = actor.hasRole(AppConstants.ROLE_ADMIN)
            || actor.hasRole(AppConstants.ROLE_PROCUREMENT)
            || actor.hasRole(AppConstants.ROLE_FINANCE);

        if (!privileged) {
            if (!actor.hasRole(AppConstants.ROLE_DEPT_HEAD)) {
                throw new ForbiddenException(
                    "Reports are available to FINANCE, ADMIN, PROCUREMENT and DEPT_HEAD users.");
            }
            if (!"spend-by-department".equals(reportType)) {
                throw new ForbiddenException(
                    "A department head can only view the spend-by-department report for their own department.");
            }
            if (actor.getDepartment() == null) {
                throw new BusinessException("NO_DEPARTMENT", "Your account is not assigned to a department.");
            }
            return reportRepo.getSpendByDepartmentScoped(
                from, to, actor.getDepartment().getDepartmentId());
        }

        return switch (reportType) {
            case "spend-by-department" -> reportRepo.getSpendByDepartment(from, to);
            case "spend-by-category"   -> reportRepo.getSpendByCategory(from, to);
            case "spend-by-supplier"   -> reportRepo.getSpendBySupplier(from, to);
            case "monthly-spend"       -> reportRepo.getMonthlySpend(from, to);
            case "supplier-scorecard"  -> reportRepo.getSupplierScorecard();
            case "approval-turnaround" -> reportRepo.getApprovalTurnaround();
            case "price-variance"      -> reportRepo.getPriceVariance();
            case "po-status"           -> reportRepo.getPoStatusSummary();
            case "budget-variance"     -> reportRepo.getBudgetVariance();
            default -> throw new BusinessException("INVALID_REPORT_TYPE", "Unexpected report type: " + reportType);
        };
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPoTracking(Long poId) {
        return reportRepo.getPoTracking(poId);
    }
}
