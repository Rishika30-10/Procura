package com.example.enterpriseprocurement.repository.report;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Repository for SQL Server reporting views and table-valued functions.
 * Uses NamedParameterJdbcTemplate — not JPA — because views and TVFs are read-only.
 */
@Repository
public class ReportJdbcRepository {

    private final NamedParameterJdbcTemplate namedJdbc;

    public ReportJdbcRepository(NamedParameterJdbcTemplate namedJdbc) {
        this.namedJdbc = namedJdbc;
    }

    // ── Table-Valued Function Calls ───────────────────────────────────────────

    public List<Map<String, Object>> getSpendByDepartment(LocalDate from, LocalDate to) {
        return namedJdbc.queryForList(
            "SELECT * FROM dbo.fn_spend_by_department(:from, :to) ORDER BY total_spend DESC",
            dateParams(from, to));
    }

    public List<Map<String, Object>> getSpendByCategory(LocalDate from, LocalDate to) {
        return namedJdbc.queryForList(
            "SELECT * FROM dbo.fn_spend_by_category(:from, :to) ORDER BY total_spend DESC",
            dateParams(from, to));
    }

    public List<Map<String, Object>> getSpendBySupplier(LocalDate from, LocalDate to) {
        return namedJdbc.queryForList(
            "SELECT * FROM dbo.fn_spend_by_supplier(:from, :to) ORDER BY total_spend DESC",
            dateParams(from, to));
    }

    public List<Map<String, Object>> getMonthlySpend(LocalDate from, LocalDate to) {
        return namedJdbc.queryForList(
            "SELECT * FROM dbo.fn_monthly_spend(:from, :to) ORDER BY year_no, month_no",
            dateParams(from, to));
    }

    // ── View Queries ──────────────────────────────────────────────────────────

    public List<Map<String, Object>> getSupplierScorecard() {
        return namedJdbc.queryForList(
            "SELECT * FROM dbo.vw_supplier_scorecard ORDER BY total_spend DESC",
            new MapSqlParameterSource());
    }

    public List<Map<String, Object>> getApprovalTurnaround() {
        return namedJdbc.queryForList(
            "SELECT * FROM dbo.vw_approval_turnaround ORDER BY turnaround_hours DESC",
            new MapSqlParameterSource());
    }

    public List<Map<String, Object>> getPriceVariance() {
        return namedJdbc.queryForList(
            "SELECT * FROM dbo.vw_price_variance ORDER BY price_spread_percent DESC",
            new MapSqlParameterSource());
    }

    public List<Map<String, Object>> getPoStatusSummary() {
        return namedJdbc.queryForList(
            "SELECT * FROM dbo.vw_po_status_summary ORDER BY po_count DESC",
            new MapSqlParameterSource());
    }

    /**
     * Budget versus committed spend per department. Committed spend is the total of all
     * non-cancelled purchase orders raised for the department; departments without POs still appear.
     */
    public List<Map<String, Object>> getBudgetVariance() {
        return namedJdbc.queryForList("""
            SELECT d.department_id,
                   d.name AS department_name,
                   d.budget_limit,
                   COALESCE(SUM(po.total_amount), 0) AS committed_spend,
                   d.budget_limit - COALESCE(SUM(po.total_amount), 0) AS remaining_budget,
                   CASE WHEN d.budget_limit IS NULL OR d.budget_limit = 0 THEN NULL
                        ELSE CAST(COALESCE(SUM(po.total_amount), 0) * 100.0 / d.budget_limit AS DECIMAL(9,2))
                   END AS budget_used_percent,
                   COUNT(DISTINCT po.po_id) AS po_count
            FROM dbo.departments d
            LEFT JOIN dbo.purchase_requisitions pr ON pr.department_id = d.department_id
            LEFT JOIN dbo.purchase_orders po ON po.pr_id = pr.pr_id AND po.status <> 'CANCELLED'
            WHERE d.is_active = 1
            GROUP BY d.department_id, d.name, d.budget_limit
            ORDER BY budget_used_percent DESC
            """, new MapSqlParameterSource());
    }

    public Map<String, Object> getDashboardSummary() {
        List<Map<String, Object>> rows = namedJdbc.queryForList(
            "SELECT * FROM dbo.vw_dashboard_summary", new MapSqlParameterSource());
        return rows.isEmpty() ? Map.of() : rows.get(0);
    }

    public List<Map<String, Object>> getPoTracking(Long poId) {
        return namedJdbc.queryForList(
            "SELECT * FROM dbo.vw_po_tracking WHERE po_id = :poId",
            new MapSqlParameterSource("poId", poId));
    }

    // ── Spend by department scoped to a single department (DEPT_HEAD) ─────────

    public List<Map<String, Object>> getSpendByDepartmentScoped(LocalDate from, LocalDate to, Long departmentId) {
        MapSqlParameterSource params = dateParams(from, to).addValue("deptId", departmentId);
        return namedJdbc.queryForList(
            "SELECT * FROM dbo.fn_spend_by_department(:from, :to) WHERE department_id = :deptId",
            params);
    }

    // ── Helper ────────────────────────────────────────────────────────────────

    private MapSqlParameterSource dateParams(LocalDate from, LocalDate to) {
        return new MapSqlParameterSource()
            .addValue("from", from)
            .addValue("to", to);
    }
}
