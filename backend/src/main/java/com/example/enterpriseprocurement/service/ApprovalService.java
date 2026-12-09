package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.dto.request.ApproveStepRequest;
import com.example.enterpriseprocurement.dto.request.RejectStepRequest;
import com.example.enterpriseprocurement.dto.response.ApprovalStepResponse;
import com.example.enterpriseprocurement.dto.response.UserSummary;
import com.example.enterpriseprocurement.entity.ApprovalStep;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.enums.StepStatus;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.repository.ApprovalStepRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

/**
 * Thin orchestration layer between ApprovalController and WorkflowService.
 */
@Service
public class ApprovalService {

    private final ApprovalStepRepository stepRepository;
    private final WorkflowService workflowService;

    public ApprovalService(ApprovalStepRepository stepRepository, WorkflowService workflowService) {
        this.stepRepository = stepRepository;
        this.workflowService = workflowService;
    }

    @Transactional(readOnly = true)
    public List<ApprovalStepResponse> getMyPendingApprovals(User actor) {
        return stepRepository.findByApprover_UserIdAndStatus(
                actor.getUserId(), StepStatus.PENDING,
                PageRequest.of(0, AppConstants.MAX_PAGE_SIZE, Sort.by("dueDate").ascending()))
            .getContent().stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public Page<ApprovalStepResponse> getPendingApprovals(User actor, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by("dueDate").ascending());
        return stepRepository.findByApprover_UserIdAndStatus(actor.getUserId(), StepStatus.PENDING, pageable)
            .map(this::toResponse);
    }

    /** Steps the actor has acted on — approvals and rejections. */
    @Transactional(readOnly = true)
    public Page<ApprovalStepResponse> getApprovalHistory(User actor, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by("actedAt").descending());
        return stepRepository.findByApprover_UserIdAndStatusIn(
                actor.getUserId(), Set.of(StepStatus.APPROVED, StepStatus.REJECTED), pageable)
            .map(this::toResponse);
    }

    /** Overdue steps — computed live from due_date, for ADM/PROC monitoring. */
    @Transactional(readOnly = true)
    public List<ApprovalStepResponse> getOverdueSteps() {
        return stepRepository.findByStatusAndDueDateBefore(StepStatus.PENDING, LocalDateTime.now())
            .stream().map(this::toResponse).toList();
    }

    @Transactional
    public ApprovalStepResponse approve(Long stepId, ApproveStepRequest req, User actor) {
        ApprovalStep step = findById(stepId);
        workflowService.approve(step, actor, req.comment());
        return toResponse(stepRepository.findById(stepId).orElseThrow());
    }

    @Transactional
    public ApprovalStepResponse reject(Long stepId, RejectStepRequest req, User actor) {
        ApprovalStep step = findById(stepId);
        workflowService.reject(step, actor, req.comment());
        return toResponse(stepRepository.findById(stepId).orElseThrow());
    }

    @Transactional(readOnly = true)
    public List<ApprovalStepResponse> getStepsForPr(Long prId) {
        return stepRepository.findByPurchaseRequisition_PrIdOrderByLevelNoAsc(prId)
            .stream().map(this::toResponse).toList();
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private ApprovalStep findById(Long stepId) {
        return stepRepository.findById(stepId)
            .orElseThrow(() -> new ResourceNotFoundException("ApprovalStep", stepId));
    }

    private ApprovalStepResponse toResponse(ApprovalStep s) {
        UserSummary approver = new UserSummary(
            s.getApprover().getUserId(), s.getApprover().getFullName(), s.getApprover().getEmail());
        return new ApprovalStepResponse(
            s.getStepId(), s.getLevelNo(), s.getApproverRole(), approver,
            s.getStatus(), s.getComments(), s.getDueDate(), s.getActedAt(), s.isOverdue());
    }
}
