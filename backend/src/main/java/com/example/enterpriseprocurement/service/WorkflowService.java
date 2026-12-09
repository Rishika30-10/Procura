package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.entity.*;
import com.example.enterpriseprocurement.enums.PrStatus;
import com.example.enterpriseprocurement.enums.StepStatus;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ForbiddenException;
import com.example.enterpriseprocurement.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

/**
 * Central workflow engine for requisition approval.
 *
 * Rule matching strategy (deterministic):
 *  1. Filter active rules where minAmount <= total <= maxAmount
 *  2. Score specificity: department match = +2, category match = +1
 *  3. Highest score wins; ties broken by lowest rule id
 */
@Service
public class WorkflowService {

    private static final Logger log = LoggerFactory.getLogger(WorkflowService.class);

    private final ApprovalRuleRepository approvalRuleRepository;
    private final ApprovalStepRepository approvalStepRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Value("${app.approval.due-days:2}")
    private int approvalDueDays;

    public WorkflowService(
        ApprovalRuleRepository approvalRuleRepository,
        ApprovalStepRepository approvalStepRepository,
        UserRepository userRepository,
        NotificationService notificationService
    ) {
        this.approvalRuleRepository = approvalRuleRepository;
        this.approvalStepRepository = approvalStepRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    /**
     * Matches a rule, builds the approval steps, moves the PR to IN_APPROVAL and
     * notifies the first approver. Must run inside the caller's transaction.
     */
    public void initializeWorkflow(PurchaseRequisition pr) {
        log.info("Initializing workflow for PR: {}", pr.getPrNumber());

        ApprovalRule rule = findMatchingRule(pr);
        List<ApprovalRuleLevel> levels = rule.getLevels();

        if (levels.isEmpty()) {
            throw new BusinessException("WORKFLOW_NO_LEVELS",
                "Approval rule '" + rule.getName() + "' has no approval levels configured.");
        }

        // Audit snapshot of the rule that routed this requisition
        pr.setApprovalRule(rule);
        pr.setRuleMinAmount(rule.getMinAmount());
        pr.setRuleMaxAmount(rule.getMaxAmount());

        for (ApprovalRuleLevel level : levels) {
            User approver = resolveApprover(level.getApproverRole(), pr);

            ApprovalStep step = new ApprovalStep();
            step.setPurchaseRequisition(pr);
            step.setLevelNo(level.getLevelNo());
            step.setApproverRole(level.getApproverRole());
            step.setApprover(approver);
            step.setStatus(level.getLevelNo() == 1 ? StepStatus.PENDING : StepStatus.WAITING);
            step.setDueDate(LocalDateTime.now().plusDays(approvalDueDays));
            approvalStepRepository.save(step);
            pr.getApprovalSteps().add(step);
        }

        pr.setStatus(PrStatus.IN_APPROVAL);
        pr.setCurrentLevel(1);

        ApprovalStep firstStep = approvalStepRepository
            .findByPurchaseRequisition_PrIdAndLevelNo(pr.getPrId(), 1)
            .orElseThrow(() -> new BusinessException("WORKFLOW_ERROR",
                "First approval step not found after creation."));

        notificationService.notifyApprovalRequired(
            firstStep.getApprover().getUserId(), pr.getPrNumber(), pr.getPrId());

        log.info("Workflow initialized for PR: {} with {} levels, first approver: {}",
            pr.getPrNumber(), levels.size(), firstStep.getApprover().getEmail());
    }

    /** Approves a step: advances to the next level, or approves the requisition. */
    @Transactional
    public void approve(ApprovalStep step, User actor, String comment) {
        validateStepAction(step, actor);

        step.setStatus(StepStatus.APPROVED);
        step.setComments(truncate(comment));
        step.setActedAt(LocalDateTime.now());
        approvalStepRepository.save(step);

        PurchaseRequisition pr = step.getPurchaseRequisition();

        ApprovalStep nextStep = approvalStepRepository
            .findByPurchaseRequisition_PrIdOrderByLevelNoAsc(pr.getPrId())
            .stream()
            .filter(s -> s.getStatus() == StepStatus.WAITING)
            .min(Comparator.comparing(ApprovalStep::getLevelNo))
            .orElse(null);

        if (nextStep != null) {
            nextStep.setStatus(StepStatus.PENDING);
            nextStep.setDueDate(LocalDateTime.now().plusDays(approvalDueDays));
            approvalStepRepository.save(nextStep);
            pr.setCurrentLevel(nextStep.getLevelNo());

            notificationService.notifyApprovalRequired(
                nextStep.getApprover().getUserId(), pr.getPrNumber(), pr.getPrId());

            log.info("PR {} advanced to level {} — approver: {}",
                pr.getPrNumber(), nextStep.getLevelNo(), nextStep.getApprover().getEmail());
        } else {
            pr.setStatus(PrStatus.APPROVED);
            pr.setCurrentLevel(0);

            notificationService.notifyPrApproved(
                pr.getRequester().getUserId(), pr.getPrNumber(), pr.getPrId());

            log.info("PR {} fully approved.", pr.getPrNumber());
        }
    }

    /** Rejects a step: remaining levels are SKIPPED and the requisition is REJECTED. */
    @Transactional
    public void reject(ApprovalStep step, User actor, String comment) {
        if (comment == null || comment.isBlank()) {
            throw new BusinessException("REJECTION_COMMENT_REQUIRED",
                "A comment is required when rejecting a requisition.");
        }
        validateStepAction(step, actor);

        step.setStatus(StepStatus.REJECTED);
        step.setComments(truncate(comment));
        step.setActedAt(LocalDateTime.now());
        approvalStepRepository.save(step);

        PurchaseRequisition pr = step.getPurchaseRequisition();

        List<ApprovalStep> allSteps = approvalStepRepository
            .findByPurchaseRequisition_PrIdOrderByLevelNoAsc(pr.getPrId());
        allSteps.stream()
            .filter(s -> s.getStatus() == StepStatus.WAITING)
            .forEach(s -> {
                s.setStatus(StepStatus.SKIPPED);
                approvalStepRepository.save(s);
            });

        pr.setStatus(PrStatus.REJECTED);
        pr.setCurrentLevel(0);

        notificationService.notifyPrRejected(
            pr.getRequester().getUserId(), pr.getPrNumber(), pr.getPrId(), comment);

        log.info("PR {} rejected at level {} by {}", pr.getPrNumber(), step.getLevelNo(), actor.getEmail());
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private void validateStepAction(ApprovalStep step, User actor) {
        if (step.getStatus() != StepStatus.PENDING) {
            throw new BusinessException("STEP_NOT_PENDING",
                "This approval step is not in PENDING status. Current status: " + step.getStatus());
        }
        if (!step.getApprover().getUserId().equals(actor.getUserId())) {
            throw new ForbiddenException("You are not assigned as the approver for this step. " +
                "Assigned approver: " + step.getApprover().getEmail());
        }
        if (step.getPurchaseRequisition().getStatus() != PrStatus.IN_APPROVAL) {
            throw new BusinessException("PR_NOT_IN_APPROVAL",
                "The requisition is not in IN_APPROVAL status. Current: " +
                step.getPurchaseRequisition().getStatus());
        }
    }

    private ApprovalRule findMatchingRule(PurchaseRequisition pr) {
        List<ApprovalRule> candidates = approvalRuleRepository.findActiveRulesForAmount(pr.getTotalAmount());

        if (candidates.isEmpty()) {
            throw new BusinessException("NO_APPROVAL_RULE",
                "No active approval rule found for requisition amount: " + pr.getTotalAmount() +
                ". Please contact an administrator to configure approval rules.");
        }

        return candidates.stream()
            .max(Comparator.comparingInt((ApprovalRule rule) -> scoreRule(rule, pr))
                .thenComparing(Comparator.comparingLong(ApprovalRule::getRuleId).reversed()))
            .orElseThrow(() -> new BusinessException("NO_APPROVAL_RULE", "Could not select an approval rule."));
    }

    private int scoreRule(ApprovalRule rule, PurchaseRequisition pr) {
        int score = 0;
        if (rule.getDepartment() != null && pr.getDepartment() != null &&
            rule.getDepartment().getDepartmentId().equals(pr.getDepartment().getDepartmentId())) {
            score += 2;
        }
        if (rule.getCategory() != null && pr.getItems() != null) {
            boolean categoryMatch = pr.getItems().stream()
                .anyMatch(item -> item.getItem() != null && item.getItem().getCategory() != null &&
                    item.getItem().getCategory().getCategoryId().equals(rule.getCategory().getCategoryId()));
            if (categoryMatch) score += 1;
        }
        return score;
    }

    /**
     * MANAGER → requester's manager, DEPT_HEAD → department head, FINANCE → first active finance user.
     */
    private User resolveApprover(String role, PurchaseRequisition pr) {
        return switch (role) {
            case AppConstants.ROLE_MANAGER -> resolveManager(pr);
            case AppConstants.ROLE_DEPT_HEAD -> resolveDeptHead(pr);
            case AppConstants.ROLE_FINANCE -> resolveFinanceUser();
            default -> throw new BusinessException("UNKNOWN_APPROVER_ROLE",
                "Unknown approver role: " + role + ". Cannot resolve approver.");
        };
    }

    private User resolveManager(PurchaseRequisition pr) {
        User requester = pr.getRequester();
        if (requester.getManager() == null) {
            throw new BusinessException("NO_MANAGER_ASSIGNED",
                "No manager assigned to user '" + requester.getEmail() +
                "'. Cannot route approval. Please configure a manager for this user.");
        }
        return requester.getManager();
    }

    private User resolveDeptHead(PurchaseRequisition pr) {
        Department dept = pr.getDepartment();
        if (dept.getHeadUser() == null) {
            throw new BusinessException("NO_DEPT_HEAD",
                "Department '" + dept.getName() + "' has no head configured. " +
                "Cannot route DEPT_HEAD approval. Please assign a department head.");
        }
        return dept.getHeadUser();
    }

    private User resolveFinanceUser() {
        List<User> financeUsers = userRepository.findActiveUsersByRole(AppConstants.ROLE_FINANCE);
        if (financeUsers.isEmpty()) {
            throw new BusinessException("NO_FINANCE_USER",
                "No active FINANCE role user found. Cannot route requisition for finance approval.");
        }
        return financeUsers.get(0);
    }

    private String truncate(String comment) {
        if (comment == null) return null;
        return comment.length() > 500 ? comment.substring(0, 500) : comment;
    }
}
