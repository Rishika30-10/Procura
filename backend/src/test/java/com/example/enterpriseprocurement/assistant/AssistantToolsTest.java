package com.example.enterpriseprocurement.assistant;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.entity.Role;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.enums.UserStatus;
import com.example.enterpriseprocurement.service.ApprovalService;
import com.example.enterpriseprocurement.service.DashboardService;
import com.example.enterpriseprocurement.service.PurchaseOrderService;
import com.example.enterpriseprocurement.service.ReportService;
import com.example.enterpriseprocurement.service.RequisitionService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Role gating for the assistant's read-only tools. These tools must never expose
 * data or reports the caller could not already open in the UI.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("AssistantTools role gating")
class AssistantToolsTest {

    @Mock private ApprovalService approvalService;
    @Mock private RequisitionService requisitionService;
    @Mock private PurchaseOrderService purchaseOrderService;
    @Mock private ReportService reportService;
    @Mock private DashboardService dashboardService;

    private AssistantTools tools;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        tools = new AssistantTools(approvalService, requisitionService, purchaseOrderService,
            reportService, dashboardService, objectMapper);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private User user(String... roleNames) {
        User user = new User();
        user.setUserId(42L);
        user.setFullName("Test User");
        user.setEmail("test@proc.com");
        user.setStatus(UserStatus.ACTIVE);
        for (String roleName : roleNames) {
            Role role = new Role();
            role.setRoleName(roleName);
            user.getRoles().add(role);
        }
        return user;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> callTool(String name, User actor) {
        return (Map<String, Object>) tools.call(name, null, actor);
    }

    private List<String> declaredToolNames(User actor) {
        List<String> names = new ArrayList<>();
        for (JsonNode node : tools.declarationsFor(actor)) {
            names.add(node.path("name").asText());
        }
        return names;
    }

    // ── Tests ─────────────────────────────────────────────────────────────────

    @Test
    @DisplayName("employee cannot run budget variance and the report service is never touched")
    void employeeCannotRunBudgetVariance() {
        User employee = user(AppConstants.ROLE_EMPLOYEE);

        Map<String, Object> result = callTool("get_budget_variance", employee);

        assertThat(result).containsEntry("error", "not permitted");
        verifyNoInteractions(reportService);
    }

    @Test
    @DisplayName("department head may read scoped spend but not budget variance or supplier scorecard")
    void departmentHeadScope() {
        User deptHead = user(AppConstants.ROLE_DEPT_HEAD);

        assertThat(tools.isAllowed("get_spend_summary", deptHead)).isTrue();
        assertThat(tools.isAllowed("get_budget_variance", deptHead)).isFalse();
        assertThat(tools.isAllowed("get_supplier_scorecard", deptHead)).isFalse();
    }

    @Test
    @DisplayName("declarations offered to an employee exclude tools they may not use")
    void declarationsAreFilteredByRole() {
        User employee = user(AppConstants.ROLE_EMPLOYEE);

        List<String> declared = declaredToolNames(employee);

        assertThat(declared).contains("get_my_requisitions", "get_purchase_orders", "get_dashboard_summary");
        assertThat(declared).doesNotContain("get_budget_variance", "get_supplier_scorecard",
            "get_my_pending_approvals");
    }

    @Test
    @DisplayName("finance receives every tool, including budget variance and supplier scorecard")
    void financeGetsAllTools() {
        User finance = user(AppConstants.ROLE_FINANCE);

        assertThat(declaredToolNames(finance)).contains(
            "get_my_pending_approvals", "get_my_requisitions", "get_purchase_orders",
            "get_budget_variance", "get_spend_summary", "get_supplier_scorecard",
            "get_dashboard_summary");
    }

    @Test
    @DisplayName("manager can list their pending approvals")
    void managerCanListPendingApprovals() {
        User manager = user(AppConstants.ROLE_MANAGER);
        when(approvalService.getMyPendingApprovals(manager)).thenReturn(List.of());

        Map<String, Object> result = callTool("get_my_pending_approvals", manager);

        assertThat(result).containsEntry("tool", "get_my_pending_approvals");
        assertThat(result).containsEntry("count", 0);
        verify(approvalService).getMyPendingApprovals(manager);
    }

    @Test
    @DisplayName("employee purchase orders are scoped to their own requisitions")
    void employeePurchaseOrdersAreScoped() {
        User employee = user(AppConstants.ROLE_EMPLOYEE);
        when(purchaseOrderService.listMy(any(User.class), anyInt(), anyInt())).thenReturn(Page.empty());

        Map<String, Object> result = callTool("get_purchase_orders", employee);

        assertThat(result).containsEntry("tool", "get_purchase_orders");
        verify(purchaseOrderService).listMy(employee, 0, AssistantTools.MAX_ROWS);
        verify(purchaseOrderService, never()).list(any(), anyInt(), anyInt());
    }

    @Test
    @DisplayName("procurement may list all purchase orders")
    void procurementListsAllPurchaseOrders() {
        User procurement = user(AppConstants.ROLE_PROCUREMENT);
        when(purchaseOrderService.list(any(), anyInt(), anyInt())).thenReturn(Page.empty());

        callTool("get_purchase_orders", procurement);

        verify(purchaseOrderService).list(null, 0, AssistantTools.MAX_ROWS);
        verify(purchaseOrderService, never()).listMy(any(User.class), anyInt(), anyInt());
    }

    @Test
    @DisplayName("unknown tools are refused")
    void unknownToolRefused() {
        Map<String, Object> result = callTool("delete_everything", user(AppConstants.ROLE_ADMIN));

        assertThat(result).containsEntry("error", "not permitted");
    }
}
