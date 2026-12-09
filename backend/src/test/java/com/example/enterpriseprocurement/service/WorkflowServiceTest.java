package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.entity.*;
import com.example.enterpriseprocurement.enums.PrStatus;
import com.example.enterpriseprocurement.enums.StepStatus;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ForbiddenException;
import com.example.enterpriseprocurement.repository.ApprovalRuleRepository;
import com.example.enterpriseprocurement.repository.ApprovalStepRepository;
import com.example.enterpriseprocurement.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit tests for WorkflowService.
 * Uses Mockito to verify rule matching, step creation, approval, and rejection logic.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("WorkflowService")
class WorkflowServiceTest {

    @Mock private ApprovalRuleRepository approvalRuleRepository;
    @Mock private ApprovalStepRepository approvalStepRepository;
    @Mock private UserRepository userRepository;
    @Mock private NotificationService notificationService;

    @InjectMocks
    private WorkflowService workflowService;

    // ─── Test Fixtures ────────────────────────────────────────────────────────

    private User makeUser(Long id, String email, String roleName) {
        Role role = new Role();
        role.setRoleId(1L);
        role.setRoleName(roleName);

        User u = new User();
        u.setUserId(id);
        u.setEmail(email);
        u.setFullName("Test User " + id);
        u.getRoles().add(role);
        return u;
    }

    private Department makeDept(Long id, String name) {
        Department d = new Department();
        d.setDepartmentId(id);
        d.setName(name);
        return d;
    }

    private ApprovalRule makeRule(Long id, BigDecimal min, BigDecimal max) {
        ApprovalRule rule = new ApprovalRule();
        rule.setRuleId(id);
        rule.setName("Rule-" + id);
        rule.setMinAmount(min);
        rule.setMaxAmount(max);
        rule.setIsActive(true);

        // Add one MANAGER level
        ApprovalRuleLevel level = new ApprovalRuleLevel();
        level.setLevelId(id * 10);
        level.setLevelNo(1);
        level.setApproverRole(AppConstants.ROLE_MANAGER);
        level.setApprovalRule(rule);
        rule.getLevels().add(level);

        return rule;
    }

    private PurchaseRequisition makePr(Long id, BigDecimal amount, User requester, Department dept) {
        PurchaseRequisition pr = new PurchaseRequisition();
        pr.setPrId(id);
        pr.setPrNumber("PR-2026-0000" + id);
        pr.setTitle("Test PR " + id);
        pr.setStatus(PrStatus.DRAFT);
        pr.setTotalAmount(amount);
        pr.setRequester(requester);
        pr.setDepartment(dept);
        return pr;
    }

    private ApprovalStep makePendingStep(Long id, PurchaseRequisition pr, User approver, int level) {
        ApprovalStep step = new ApprovalStep();
        step.setStepId(id);
        step.setPurchaseRequisition(pr);
        step.setLevelNo(level);
        step.setApprover(approver);
        step.setApproverRole(AppConstants.ROLE_MANAGER);
        step.setStatus(StepStatus.PENDING);
        return step;
    }

    // ─── initializeWorkflow ───────────────────────────────────────────────────

    @Nested
    @DisplayName("initializeWorkflow")
    class InitializeWorkflow {

        @Test
        @DisplayName("creates approval steps and sets PR to IN_APPROVAL when rule found")
        void createsStepsAndSetsStatus() {
            User manager = makeUser(2L, "manager@test.com", AppConstants.ROLE_MANAGER);
            User requester = makeUser(1L, "requester@test.com", AppConstants.ROLE_EMPLOYEE);
            requester.setManager(manager);
            Department dept = makeDept(10L, "IT");

            PurchaseRequisition pr = makePr(1L, new BigDecimal("5000.00"), requester, dept);

            ApprovalRule rule = makeRule(1L, new BigDecimal("1000.00"), new BigDecimal("10000.00"));

            when(approvalRuleRepository.findActiveRulesForAmount(pr.getTotalAmount()))
                .thenReturn(List.of(rule));

            // Capture the saved step so we can return it from findByPurchaseRequisition_PrIdAndLevelNo
            ArgumentCaptor<ApprovalStep> stepCaptor = ArgumentCaptor.forClass(ApprovalStep.class);
            when(approvalStepRepository.save(any(ApprovalStep.class))).thenAnswer(inv -> {
                ApprovalStep s = inv.getArgument(0);
                s.setStepId(100L);
                return s;
            });

            ApprovalStep savedStep = new ApprovalStep();
            savedStep.setStepId(100L);
            savedStep.setApprover(manager);
            savedStep.setLevelNo(1);
            savedStep.setStatus(StepStatus.PENDING);
            savedStep.setPurchaseRequisition(pr);

            when(approvalStepRepository.findByPurchaseRequisition_PrIdAndLevelNo(pr.getPrId(), 1))
                .thenReturn(Optional.of(savedStep));

            workflowService.initializeWorkflow(pr);

            // PR status should be IN_APPROVAL
            assertThat(pr.getStatus()).isEqualTo(PrStatus.IN_APPROVAL);
            assertThat(pr.getCurrentLevel()).isEqualTo(1);
            assertThat(pr.getApprovalRule()).isNotNull();

            // A step should have been saved
            verify(approvalStepRepository, atLeastOnce()).save(stepCaptor.capture());
            ApprovalStep createdStep = stepCaptor.getValue();
            assertThat(createdStep.getLevelNo()).isEqualTo(1);
            assertThat(createdStep.getStatus()).isEqualTo(StepStatus.PENDING);
            assertThat(createdStep.getApprover()).isEqualTo(manager);

            // Notification should be sent
            verify(notificationService).notifyApprovalRequired(eq(manager.getUserId()), eq(pr.getPrNumber()), eq(pr.getPrId()));
        }

        @Test
        @DisplayName("throws BusinessException when no matching approval rule exists")
        void throwsWhenNoRule() {
            User requester = makeUser(1L, "req@test.com", AppConstants.ROLE_EMPLOYEE);
            Department dept = makeDept(10L, "HR");
            PurchaseRequisition pr = makePr(1L, new BigDecimal("99999.00"), requester, dept);

            when(approvalRuleRepository.findActiveRulesForAmount(any())).thenReturn(Collections.emptyList());

            assertThatThrownBy(() -> workflowService.initializeWorkflow(pr))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("No active approval rule");
        }

        @Test
        @DisplayName("throws BusinessException when rule has no levels configured")
        void throwsWhenRuleHasNoLevels() {
            User requester = makeUser(1L, "req@test.com", AppConstants.ROLE_EMPLOYEE);
            Department dept = makeDept(10L, "Finance");
            PurchaseRequisition pr = makePr(1L, new BigDecimal("5000.00"), requester, dept);

            ApprovalRule emptyRule = new ApprovalRule();
            emptyRule.setRuleId(99L);
            emptyRule.setName("Empty Rule");
            emptyRule.setMinAmount(BigDecimal.ZERO);
            emptyRule.setMaxAmount(new BigDecimal("99999.00"));
            emptyRule.setIsActive(true);
            // No levels added

            when(approvalRuleRepository.findActiveRulesForAmount(any())).thenReturn(List.of(emptyRule));

            assertThatThrownBy(() -> workflowService.initializeWorkflow(pr))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("no approval levels");
        }

        @Test
        @DisplayName("sets second and subsequent steps to WAITING status")
        void subsequentStepsAreWaiting() {
            User manager = makeUser(2L, "mgr@test.com", AppConstants.ROLE_MANAGER);
            User finance = makeUser(3L, "fin@test.com", AppConstants.ROLE_FINANCE);
            User requester = makeUser(1L, "req@test.com", AppConstants.ROLE_EMPLOYEE);
            requester.setManager(manager);
            Department dept = makeDept(10L, "Sales");

            PurchaseRequisition pr = makePr(1L, new BigDecimal("5000.00"), requester, dept);

            // Rule with 2 levels: MANAGER then FINANCE
            ApprovalRule rule = new ApprovalRule();
            rule.setRuleId(1L);
            rule.setName("Two-level rule");
            rule.setMinAmount(BigDecimal.ZERO);
            rule.setMaxAmount(new BigDecimal("999999.00"));
            rule.setIsActive(true);

            ApprovalRuleLevel level1 = new ApprovalRuleLevel();
            level1.setLevelId(1L);
            level1.setLevelNo(1);
            level1.setApproverRole(AppConstants.ROLE_MANAGER);
            level1.setApprovalRule(rule);

            ApprovalRuleLevel level2 = new ApprovalRuleLevel();
            level2.setLevelId(2L);
            level2.setLevelNo(2);
            level2.setApproverRole(AppConstants.ROLE_FINANCE);
            level2.setApprovalRule(rule);

            rule.getLevels().add(level1);
            rule.getLevels().add(level2);

            when(approvalRuleRepository.findActiveRulesForAmount(any())).thenReturn(List.of(rule));
            when(userRepository.findActiveUsersByRole(AppConstants.ROLE_FINANCE)).thenReturn(List.of(finance));

            ArgumentCaptor<ApprovalStep> captor = ArgumentCaptor.forClass(ApprovalStep.class);
            when(approvalStepRepository.save(any(ApprovalStep.class))).thenAnswer(inv -> {
                ApprovalStep s = inv.getArgument(0);
                s.setStepId((long) (s.getLevelNo() + 100));
                return s;
            });

            ApprovalStep firstStep = new ApprovalStep();
            firstStep.setStepId(101L);
            firstStep.setApprover(manager);
            firstStep.setLevelNo(1);
            firstStep.setStatus(StepStatus.PENDING);
            firstStep.setPurchaseRequisition(pr);

            when(approvalStepRepository.findByPurchaseRequisition_PrIdAndLevelNo(pr.getPrId(), 1))
                .thenReturn(Optional.of(firstStep));

            workflowService.initializeWorkflow(pr);

            verify(approvalStepRepository, times(2)).save(captor.capture());
            List<ApprovalStep> saved = captor.getAllValues();
            assertThat(saved.get(0).getStatus()).isEqualTo(StepStatus.PENDING); // level 1
            assertThat(saved.get(1).getStatus()).isEqualTo(StepStatus.WAITING); // level 2
        }
    }

    // ─── approve ──────────────────────────────────────────────────────────────

    @Nested
    @DisplayName("approve")
    class Approve {

        @Test
        @DisplayName("marks step APPROVED and advances to next step")
        void approvesStepAndAdvances() {
            User approver = makeUser(2L, "mgr@test.com", AppConstants.ROLE_MANAGER);
            Department dept = makeDept(10L, "IT");
            PurchaseRequisition pr = makePr(1L, new BigDecimal("5000.00"), approver, dept);
            pr.setStatus(PrStatus.IN_APPROVAL);
            pr.setCurrentLevel(1);

            ApprovalStep step1 = makePendingStep(1L, pr, approver, 1);

            User finance = makeUser(3L, "fin@test.com", AppConstants.ROLE_FINANCE);
            ApprovalStep step2 = makePendingStep(2L, pr, finance, 2);
            step2.setStatus(StepStatus.WAITING);

            when(approvalStepRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
            when(approvalStepRepository.findByPurchaseRequisition_PrIdOrderByLevelNoAsc(pr.getPrId()))
                .thenReturn(List.of(step1, step2));

            workflowService.approve(step1, approver, "Looks good");

            assertThat(step1.getStatus()).isEqualTo(StepStatus.APPROVED);
            assertThat(step1.getComments()).isEqualTo("Looks good");
            assertThat(step1.getActedAt()).isNotNull();

            // step2 should be advanced to PENDING
            assertThat(step2.getStatus()).isEqualTo(StepStatus.PENDING);
        }

        @Test
        @DisplayName("marks PR as APPROVED when last step is approved")
        void prApprovedWhenFinalStepDone() {
            User approver = makeUser(2L, "mgr@test.com", AppConstants.ROLE_MANAGER);
            Department dept = makeDept(10L, "IT");
            PurchaseRequisition pr = makePr(1L, new BigDecimal("5000.00"), approver, dept);
            pr.setStatus(PrStatus.IN_APPROVAL);
            pr.setCurrentLevel(1);

            ApprovalStep step = makePendingStep(1L, pr, approver, 1);

            when(approvalStepRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
            // No next step — final level
            when(approvalStepRepository.findByPurchaseRequisition_PrIdOrderByLevelNoAsc(pr.getPrId()))
                .thenReturn(List.of(step));

            workflowService.approve(step, approver, "Approved!");

            assertThat(pr.getStatus()).isEqualTo(PrStatus.APPROVED);
            assertThat(pr.getCurrentLevel()).isZero();
        }

        @Test
        @DisplayName("throws ForbiddenException when wrong approver acts on a step")
        void throwsWhenWrongApprover() {
            User assignedApprover = makeUser(2L, "mgr@test.com", AppConstants.ROLE_MANAGER);
            User wrongUser = makeUser(99L, "intruder@test.com", AppConstants.ROLE_EMPLOYEE);
            Department dept = makeDept(10L, "IT");
            PurchaseRequisition pr = makePr(1L, new BigDecimal("5000.00"), assignedApprover, dept);
            pr.setStatus(PrStatus.IN_APPROVAL);

            ApprovalStep step = makePendingStep(1L, pr, assignedApprover, 1);

            assertThatThrownBy(() -> workflowService.approve(step, wrongUser, "Trying to approve"))
                .isInstanceOf(ForbiddenException.class);
        }

        @Test
        @DisplayName("throws BusinessException when step is not in PENDING status")
        void throwsWhenStepNotPending() {
            User approver = makeUser(2L, "mgr@test.com", AppConstants.ROLE_MANAGER);
            Department dept = makeDept(10L, "IT");
            PurchaseRequisition pr = makePr(1L, new BigDecimal("5000.00"), approver, dept);
            pr.setStatus(PrStatus.IN_APPROVAL);

            ApprovalStep step = makePendingStep(1L, pr, approver, 1);
            step.setStatus(StepStatus.APPROVED); // Already approved

            assertThatThrownBy(() -> workflowService.approve(step, approver, "again"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("not in PENDING");
        }
    }

    // ─── reject ───────────────────────────────────────────────────────────────

    @Nested
    @DisplayName("reject")
    class Reject {

        @Test
        @DisplayName("marks step and PR as REJECTED")
        void rejectsStepAndPr() {
            User approver = makeUser(2L, "mgr@test.com", AppConstants.ROLE_MANAGER);
            Department dept = makeDept(10L, "IT");
            PurchaseRequisition pr = makePr(1L, new BigDecimal("5000.00"), approver, dept);
            pr.setStatus(PrStatus.IN_APPROVAL);
            pr.setRequester(makeUser(1L, "req@test.com", AppConstants.ROLE_EMPLOYEE));

            ApprovalStep step = makePendingStep(1L, pr, approver, 1);

            when(approvalStepRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

            workflowService.reject(step, approver, "Budget exceeded");

            assertThat(step.getStatus()).isEqualTo(StepStatus.REJECTED);
            assertThat(step.getComments()).isEqualTo("Budget exceeded");
            assertThat(pr.getStatus()).isEqualTo(PrStatus.REJECTED);
        }

        @Test
        @DisplayName("throws ForbiddenException when wrong user tries to reject")
        void throwsWhenWrongUser() {
            User assignedApprover = makeUser(2L, "mgr@test.com", AppConstants.ROLE_MANAGER);
            User wrongUser = makeUser(99L, "other@test.com", AppConstants.ROLE_EMPLOYEE);
            Department dept = makeDept(10L, "IT");
            PurchaseRequisition pr = makePr(1L, new BigDecimal("5000.00"), assignedApprover, dept);
            pr.setStatus(PrStatus.IN_APPROVAL);

            ApprovalStep step = makePendingStep(1L, pr, assignedApprover, 1);

            assertThatThrownBy(() -> workflowService.reject(step, wrongUser, "reason"))
                .isInstanceOf(ForbiddenException.class);
        }
    }
}

