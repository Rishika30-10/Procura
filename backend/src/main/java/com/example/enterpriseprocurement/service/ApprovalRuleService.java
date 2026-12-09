package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.dto.request.CreateApprovalRuleRequest;
import com.example.enterpriseprocurement.dto.response.ApprovalRuleResponse;
import com.example.enterpriseprocurement.dto.response.CategoryResponse;
import com.example.enterpriseprocurement.dto.response.DepartmentSummary;
import com.example.enterpriseprocurement.entity.ApprovalRule;
import com.example.enterpriseprocurement.entity.ApprovalRuleLevel;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.repository.ApprovalRuleLevelRepository;
import com.example.enterpriseprocurement.repository.ApprovalRuleRepository;
import com.example.enterpriseprocurement.repository.CategoryRepository;
import com.example.enterpriseprocurement.repository.DepartmentRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;

/**
 * Approval rule configuration. Rules are matched by WorkflowService at submission.
 */
@Service
public class ApprovalRuleService {

    private final ApprovalRuleRepository ruleRepository;
    private final ApprovalRuleLevelRepository levelRepository;
    private final DepartmentRepository departmentRepository;
    private final CategoryRepository categoryRepository;

    public ApprovalRuleService(
        ApprovalRuleRepository ruleRepository,
        ApprovalRuleLevelRepository levelRepository,
        DepartmentRepository departmentRepository,
        CategoryRepository categoryRepository
    ) {
        this.ruleRepository = ruleRepository;
        this.levelRepository = levelRepository;
        this.departmentRepository = departmentRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional
    public ApprovalRuleResponse create(CreateApprovalRuleRequest req) {
        validateAmounts(req);
        ApprovalRule rule = new ApprovalRule();
        applyFields(rule, req);
        rule.setIsActive(true);

        ApprovalRule saved = ruleRepository.save(rule);
        saveLevels(saved, req.levels());

        return toResponse(ruleRepository.findById(saved.getRuleId()).orElseThrow());
    }

    @Transactional(readOnly = true)
    public Page<ApprovalRuleResponse> list(Boolean activeOnly, Long departmentId, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by("minAmount").ascending());
        if (Boolean.TRUE.equals(activeOnly)) {
            List<ApprovalRule> activeRules = ruleRepository.findByIsActiveTrueOrderByMinAmountAsc();
            int start = (int) pageable.getOffset();
            int end = Math.min(start + pageable.getPageSize(), activeRules.size());
            List<ApprovalRule> pageContent = start >= activeRules.size()
                ? Collections.emptyList()
                : activeRules.subList(start, end);
            return new org.springframework.data.domain.PageImpl<>(
                pageContent.stream().map(this::toResponse).toList(), pageable, activeRules.size());
        }
        return ruleRepository.findAll(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public ApprovalRuleResponse getById(Long id) {
        return toResponse(findById(id));
    }

    @Transactional
    public ApprovalRuleResponse update(Long id, CreateApprovalRuleRequest req) {
        ApprovalRule rule = findById(id);
        validateAmounts(req);
        applyFields(rule, req);

        levelRepository.deleteAll(rule.getLevels());
        rule.getLevels().clear();
        ruleRepository.saveAndFlush(rule);
        saveLevels(rule, req.levels());

        return toResponse(ruleRepository.findById(id).orElseThrow());
    }

    @Transactional
    public ApprovalRuleResponse setActive(Long id, Boolean active) {
        ApprovalRule rule = findById(id);
        rule.setIsActive(active);
        return toResponse(ruleRepository.save(rule));
    }

    // ── Internal helpers ──────────────────────────────────────────────────────

    public ApprovalRule findById(Long id) {
        return ruleRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("ApprovalRule", id));
    }

    private void validateAmounts(CreateApprovalRuleRequest req) {
        if (req.maxAmount().compareTo(req.minAmount()) <= 0) {
            throw new BusinessException("INVALID_AMOUNT_RANGE",
                "maxAmount (" + req.maxAmount() + ") must be greater than minAmount (" + req.minAmount() + ").");
        }
    }

    private void applyFields(ApprovalRule rule, CreateApprovalRuleRequest req) {
        rule.setName(req.name());
        rule.setMinAmount(req.minAmount());
        rule.setMaxAmount(req.maxAmount());
        rule.setDepartment(req.departmentId() != null
            ? departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", req.departmentId()))
            : null);
        rule.setCategory(req.categoryId() != null
            ? categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", req.categoryId()))
            : null);
    }

    private void saveLevels(ApprovalRule rule, List<CreateApprovalRuleRequest.ApprovalLevelRequest> levelRequests) {
        if (levelRequests == null || levelRequests.isEmpty()) {
            throw new BusinessException("NO_LEVELS", "At least one approval level is required.");
        }
        for (CreateApprovalRuleRequest.ApprovalLevelRequest lReq : levelRequests) {
            ApprovalRuleLevel level = new ApprovalRuleLevel();
            level.setApprovalRule(rule);
            level.setLevelNo(lReq.levelNo());
            level.setApproverRole(lReq.approverRole());
            levelRepository.save(level);
        }
    }

    private ApprovalRuleResponse toResponse(ApprovalRule r) {
        DepartmentSummary deptSummary = r.getDepartment() == null ? null :
            new DepartmentSummary(r.getDepartment().getDepartmentId(), r.getDepartment().getName());

        CategoryResponse catResp = r.getCategory() == null ? null :
            new CategoryResponse(r.getCategory().getCategoryId(), r.getCategory().getName(),
                r.getCategory().getDescription(),
                r.getCategory().getParentCategory() == null ? null
                    : r.getCategory().getParentCategory().getCategoryId(),
                r.getCategory().getCreatedAt(), r.getCategory().getUpdatedAt());

        List<ApprovalRuleResponse.ApprovalRuleLevelResponse> levels = r.getLevels() == null ?
            Collections.emptyList() :
            r.getLevels().stream()
                .map(l -> new ApprovalRuleResponse.ApprovalRuleLevelResponse(
                    l.getLevelId(), l.getLevelNo(), l.getApproverRole()))
                .toList();

        return new ApprovalRuleResponse(
            r.getRuleId(), r.getName(), r.getMinAmount(), r.getMaxAmount(),
            deptSummary, catResp, r.getIsActive(), levels, r.getCreatedAt(), r.getUpdatedAt());
    }
}
