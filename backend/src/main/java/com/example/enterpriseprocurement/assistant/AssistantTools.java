package com.example.enterpriseprocurement.assistant;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.dto.response.ApprovalStepResponse;
import com.example.enterpriseprocurement.dto.response.DashboardResponse;
import com.example.enterpriseprocurement.dto.response.PurchaseOrderResponse;
import com.example.enterpriseprocurement.dto.response.RequisitionResponse;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.enums.PoStatus;
import com.example.enterpriseprocurement.enums.PrStatus;
import com.example.enterpriseprocurement.service.ApprovalService;
import com.example.enterpriseprocurement.service.DashboardService;
import com.example.enterpriseprocurement.service.PurchaseOrderService;
import com.example.enterpriseprocurement.service.ReportService;
import com.example.enterpriseprocurement.service.RequisitionService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Read-only tools exposed to the assistant. Every tool wraps an existing service method;
 * no new SQL is introduced. Each tool re-checks the caller's role before touching data,
 * and the tool list itself is filtered per role so the model never sees a forbidden tool.
 */
@Component
public class AssistantTools {

    static final int MAX_ROWS = 20;

    private static final String NOT_PERMITTED = "not permitted";

    private final ApprovalService approvalService;
    private final RequisitionService requisitionService;
    private final PurchaseOrderService purchaseOrderService;
    private final ReportService reportService;
    private final DashboardService dashboardService;
    private final ObjectMapper objectMapper;

    public AssistantTools(
        ApprovalService approvalService,
        RequisitionService requisitionService,
        PurchaseOrderService purchaseOrderService,
        ReportService reportService,
        DashboardService dashboardService,
        ObjectMapper objectMapper
    ) {
        this.approvalService = approvalService;
        this.requisitionService = requisitionService;
        this.purchaseOrderService = purchaseOrderService;
        this.reportService = reportService;
        this.dashboardService = dashboardService;
        this.objectMapper = objectMapper;
    }

    // ── Role gating ───────────────────────────────────────────────────────────

    /** Tools the given user may use. Kept in one place so tests can assert it. */
    public boolean isAllowed(String tool, User actor) {
        return switch (tool) {
            case "get_my_pending_approvals" ->
                hasAnyRole(actor, AppConstants.ROLE_MANAGER, AppConstants.ROLE_DEPT_HEAD,
                    AppConstants.ROLE_FINANCE, AppConstants.ROLE_ADMIN);
            case "get_my_requisitions", "get_purchase_orders", "get_dashboard_summary" -> true;
            case "get_budget_variance", "get_supplier_scorecard" ->
                hasAnyRole(actor, AppConstants.ROLE_FINANCE, AppConstants.ROLE_ADMIN,
                    AppConstants.ROLE_PROCUREMENT);
            case "get_spend_summary" ->
                hasAnyRole(actor, AppConstants.ROLE_FINANCE, AppConstants.ROLE_ADMIN,
                    AppConstants.ROLE_PROCUREMENT, AppConstants.ROLE_DEPT_HEAD);
            default -> false;
        };
    }

    private boolean hasAnyRole(User actor, String... roles) {
        for (String role : roles) {
            if (actor.hasRole(role)) return true;
        }
        return false;
    }

    // ── Declarations ──────────────────────────────────────────────────────────

    /** Function declarations filtered to what this user may use. */
    public ArrayNode declarationsFor(User actor) {
        ArrayNode declarations = objectMapper.createArrayNode();
        add(declarations, actor, "get_my_pending_approvals",
            "List the approval steps waiting on the signed-in user (level, role, due date, overdue flag).",
            null);
        add(declarations, actor, "get_my_requisitions",
            "List requisitions raised by the signed-in user, optionally filtered by status.",
            statusOnlySchema(PrStatus.class));
        add(declarations, actor, "get_purchase_orders",
            "List purchase orders. Procurement, admin and finance see all POs; other users only POs for their own requisitions. Use late_only to find overdue deliveries.",
            poSchema());
        add(declarations, actor, "get_budget_variance",
            "Department budgets versus committed spend: budget limit, committed, remaining, percent used.",
            null);
        add(declarations, actor, "get_spend_summary",
            "Spend by department for a date range (defaults to the last 3 months).",
            dateRangeSchema());
        add(declarations, actor, "get_supplier_scorecard",
            "Top suppliers by spend with their performance scorecard.",
            null);
        add(declarations, actor, "get_dashboard_summary",
            "Headline procurement KPIs scoped to the signed-in user.",
            null);
        return declarations;
    }

    private void add(ArrayNode declarations, User actor, String name, String description,
                     ObjectNode parameters) {
        if (!isAllowed(name, actor)) {
            return;
        }
        ObjectNode node = declarations.addObject();
        node.put("name", name);
        node.put("description", description);
        if (parameters != null) {
            node.set("parameters", parameters);
        }
    }

    private ObjectNode statusOnlySchema(Class<? extends Enum<?>> enumType) {
        ObjectNode schema = baseSchema();
        addProperty(schema, "status", "STRING",
            "Optional status filter. Allowed values: " + enumValues(enumType));
        return schema;
    }

    private ObjectNode poSchema() {
        ObjectNode schema = baseSchema();
        addProperty(schema, "status", "STRING",
            "Optional PO status filter. Allowed values: " + enumValues(PoStatus.class));
        addProperty(schema, "late_only", "BOOLEAN",
            "When true, return only open POs whose expected delivery date has passed.");
        return schema;
    }

    private ObjectNode dateRangeSchema() {
        ObjectNode schema = baseSchema();
        addProperty(schema, "from", "STRING", "Inclusive start date, ISO yyyy-MM-dd.");
        addProperty(schema, "to", "STRING", "Inclusive end date, ISO yyyy-MM-dd.");
        return schema;
    }

    private ObjectNode baseSchema() {
        ObjectNode schema = objectMapper.createObjectNode();
        schema.put("type", "OBJECT");
        schema.putObject("properties");
        return schema;
    }

    private void addProperty(ObjectNode schema, String name, String type, String description) {
        ObjectNode properties = (ObjectNode) schema.get("properties");
        ObjectNode property = properties.putObject(name);
        property.put("type", type);
        property.put("description", description);
    }

    private String enumValues(Class<? extends Enum<?>> enumType) {
        List<String> names = new ArrayList<>();
        for (Enum<?> constant : enumType.getEnumConstants()) {
            names.add(constant.name());
        }
        return String.join(", ", names);
    }

    // ── Execution ─────────────────────────────────────────────────────────────

    /**
     * Executes one tool. Returns either the payload or {"error": "..."}.
     * Permission is re-checked here even though the declaration would not have been
     * offered, because the model can still name a tool explicitly.
     */
    public Object call(String name, JsonNode args, User actor) {
        if (!isAllowed(name, actor)) {
            return Map.of("error", NOT_PERMITTED);
        }
        Map<String, Object> arguments = asMap(args);
        return switch (name) {
            case "get_my_pending_approvals" -> pendingApprovals(actor);
            case "get_my_requisitions" -> myRequisitions(actor, asString(arguments.get("status")));
            case "get_purchase_orders" -> purchaseOrders(actor, asString(arguments.get("status")),
                asBoolean(arguments.get("late_only")));
            case "get_budget_variance" -> budgetVariance(actor);
            case "get_spend_summary" -> spendSummary(actor, asString(arguments.get("from")),
                asString(arguments.get("to")));
            case "get_supplier_scorecard" -> supplierScorecard(actor);
            case "get_dashboard_summary" -> dashboard(actor);
            default -> Map.of("error", "unknown tool");
        };
    }

    private Map<String, Object> pendingApprovals(User actor) {
        List<ApprovalStepResponse> steps = approvalService.getMyPendingApprovals(actor);
        List<Map<String, Object>> rows = steps.stream().limit(MAX_ROWS).map(step -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("stepId", step.stepId());
            row.put("levelNo", step.levelNo());
            row.put("approverRole", step.approverRole());
            row.put("dueDate", step.dueDate());
            row.put("overdue", step.overdue());
            return row;
        }).toList();
        return payload("get_my_pending_approvals", rows);
    }

    private Map<String, Object> myRequisitions(User actor, String status) {
        PrStatus prStatus = status == null || status.isBlank() ? null : parseEnum(PrStatus.class, status);
        List<RequisitionResponse> requisitions =
            requisitionService.listMine(actor, prStatus, 0, MAX_ROWS).getContent();
        List<Map<String, Object>> rows = requisitions.stream().limit(MAX_ROWS).map(pr -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("prId", pr.prId());
            row.put("prNumber", pr.prNumber());
            row.put("title", pr.title());
            row.put("status", pr.status());
            row.put("priority", pr.priority());
            row.put("totalAmount", pr.totalAmount());
            row.put("currentLevel", pr.currentLevel());
            row.put("requiredByDate", pr.requiredByDate());
            row.put("createdAt", pr.createdAt());
            return row;
        }).toList();
        return payload("get_my_requisitions", rows);
    }

    private Map<String, Object> purchaseOrders(User actor, String status, boolean lateOnly) {
        PoStatus poStatus = status == null || status.isBlank() ? null : parseEnum(PoStatus.class, status);
        boolean privileged = hasAnyRole(actor, AppConstants.ROLE_PROCUREMENT,
            AppConstants.ROLE_ADMIN, AppConstants.ROLE_FINANCE);

        List<PurchaseOrderResponse> orders = new ArrayList<>(privileged
            ? purchaseOrderService.list(poStatus, 0, MAX_ROWS).getContent()
            : purchaseOrderService.listMy(actor, 0, MAX_ROWS).getContent());

        List<Map<String, Object>> rows = orders.stream()
            .filter(po -> !lateOnly || isLate(po))
            .limit(MAX_ROWS)
            .map(po -> {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("poId", po.poId());
                row.put("poNumber", po.poNumber());
                row.put("prNumber", po.prNumber());
                row.put("supplier", po.supplier() == null ? null : po.supplier().name());
                row.put("status", po.status());
                row.put("orderDate", po.orderDate());
                row.put("expectedDeliveryDate", po.expectedDeliveryDate());
                row.put("totalAmount", po.totalAmount());
                row.put("late", isLate(po));
                return row;
            }).toList();

        return payload("get_purchase_orders", rows);
    }

    /** A PO is late when it is still open and its expected delivery date has passed. */
    private boolean isLate(PurchaseOrderResponse po) {
        LocalDate expected = po.expectedDeliveryDate();
        if (expected == null || !expected.isBefore(LocalDate.now())) return false;
        Set<PoStatus> finished = Set.of(PoStatus.RECEIVED, PoStatus.CLOSED, PoStatus.CANCELLED);
        return !finished.contains(po.status());
    }

    private Map<String, Object> budgetVariance(User actor) {
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusMonths(3);
        List<Map<String, Object>> rows =
            reportService.getReport("budget-variance", from, to, actor);
        List<Map<String, Object>> limited = rows.stream().limit(MAX_ROWS).toList();
        return payload("get_budget_variance", limited);
    }

    private Map<String, Object> spendSummary(User actor, String from, String to) {
        LocalDate end = to == null || to.isBlank() ? LocalDate.now() : LocalDate.parse(to);
        LocalDate start = from == null || from.isBlank() ? end.minusMonths(3) : LocalDate.parse(from);
        if (start.isAfter(end)) {
            throw new IllegalArgumentException("'from' must be on or before 'to'.");
        }
        List<Map<String, Object>> rows =
            reportService.getReport("spend-by-department", start, end, actor);
        List<Map<String, Object>> limited = rows.stream().limit(MAX_ROWS).toList();
        Map<String, Object> payload = payload("get_spend_summary", limited);
        Map<String, Object> mutable = new LinkedHashMap<>(payload);
        mutable.put("from", start.toString());
        mutable.put("to", end.toString());
        return mutable;
    }

    private Map<String, Object> supplierScorecard(User actor) {
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusMonths(3);
        List<Map<String, Object>> rows =
            reportService.getReport("supplier-scorecard", from, to, actor);
        List<Map<String, Object>> limited = rows.stream().limit(10).toList();
        return payload("get_supplier_scorecard", limited);
    }

    private Map<String, Object> dashboard(User actor) {
        DashboardResponse d = dashboardService.getDashboard(actor);
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("draftRequisitions", d.draftRequisitions());
        summary.put("requisitionsInApproval", d.requisitionsInApproval());
        summary.put("approvedAwaitingPo", d.approvedAwaitingPo());
        summary.put("rejectedRequisitions", d.rejectedRequisitions());
        summary.put("pendingApprovals", d.pendingApprovals());
        summary.put("overdueApprovals", d.overdueApprovals());
        summary.put("openPurchaseOrders", d.openPurchaseOrders());
        summary.put("latePurchaseOrders", d.latePurchaseOrders());
        summary.put("committedSpend", d.committedSpend());
        summary.put("activeSuppliers", d.activeSuppliers());
        return Map.of("tool", "get_dashboard_summary", "summary", summary);
    }

    private Map<String, Object> payload(String tool, List<Map<String, Object>> rows) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("tool", tool);
        payload.put("count", rows.size());
        payload.put("rows", rows);
        if (rows.isEmpty()) {
            payload.put("note", "No matching records for this user.");
        }
        return payload;
    }

    // ── Argument helpers ──────────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private Map<String, Object> asMap(JsonNode args) {
        if (args == null || args.isNull() || !args.isObject()) return Map.of();
        return objectMapper.convertValue(args, Map.class);
    }

    private String asString(Object value) {
        return value == null ? null : value.toString();
    }

    private boolean asBoolean(Object value) {
        if (value instanceof Boolean b) return b;
        return value != null && Boolean.parseBoolean(value.toString());
    }

    private <E extends Enum<E>> E parseEnum(Class<E> type, String value) {
        try {
            return Enum.valueOf(type, value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(
                "Unknown " + type.getSimpleName() + " value '" + value + "'.");
        }
    }
}
