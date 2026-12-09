package com.example.enterpriseprocurement.entity;

import com.example.enterpriseprocurement.enums.Priority;
import com.example.enterpriseprocurement.enums.PrStatus;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "purchase_requisitions")
public class PurchaseRequisition extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "pr_id")
    private Long prId;

    @Column(name = "pr_number", nullable = false, unique = true, length = 30)
    private String prNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requester_id", nullable = false)
    private User requester;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "justification", length = 1000)
    private String justification;

    @Column(name = "total_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "priority", nullable = false, length = 10)
    private Priority priority = Priority.MEDIUM;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private PrStatus status = PrStatus.DRAFT;

    @Column(name = "current_level", nullable = false)
    private Integer currentLevel = 0;

    @Column(name = "required_by_date")
    private LocalDate requiredByDate;

    /** Rule applied at submission — kept as an audit snapshot. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approval_rule_id")
    private ApprovalRule approvalRule;

    @Column(name = "rule_min_amount", precision = 15, scale = 2)
    private BigDecimal ruleMinAmount;

    @Column(name = "rule_max_amount", precision = 15, scale = 2)
    private BigDecimal ruleMaxAmount;

    @Version
    @Column(name = "version", nullable = false)
    private Long version;

    @OneToMany(mappedBy = "purchaseRequisition", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    private List<RequisitionItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "purchaseRequisition", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("levelNo ASC")
    private List<ApprovalStep> approvalSteps = new ArrayList<>();

    public Long getPrId() { return prId; }
    public void setPrId(Long prId) { this.prId = prId; }
    public String getPrNumber() { return prNumber; }
    public void setPrNumber(String prNumber) { this.prNumber = prNumber; }
    public User getRequester() { return requester; }
    public void setRequester(User requester) { this.requester = requester; }
    public Department getDepartment() { return department; }
    public void setDepartment(Department department) { this.department = department; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getJustification() { return justification; }
    public void setJustification(String justification) { this.justification = justification; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }
    public Priority getPriority() { return priority; }
    public void setPriority(Priority priority) { this.priority = priority; }
    public PrStatus getStatus() { return status; }
    public void setStatus(PrStatus status) { this.status = status; }
    public Integer getCurrentLevel() { return currentLevel; }
    public void setCurrentLevel(Integer currentLevel) { this.currentLevel = currentLevel; }
    public LocalDate getRequiredByDate() { return requiredByDate; }
    public void setRequiredByDate(LocalDate requiredByDate) { this.requiredByDate = requiredByDate; }
    public ApprovalRule getApprovalRule() { return approvalRule; }
    public void setApprovalRule(ApprovalRule approvalRule) { this.approvalRule = approvalRule; }
    public BigDecimal getRuleMinAmount() { return ruleMinAmount; }
    public void setRuleMinAmount(BigDecimal ruleMinAmount) { this.ruleMinAmount = ruleMinAmount; }
    public BigDecimal getRuleMaxAmount() { return ruleMaxAmount; }
    public void setRuleMaxAmount(BigDecimal ruleMaxAmount) { this.ruleMaxAmount = ruleMaxAmount; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
    public List<RequisitionItem> getItems() { return items; }
    public void setItems(List<RequisitionItem> items) { this.items = items; }
    public List<ApprovalStep> getApprovalSteps() { return approvalSteps; }
    public void setApprovalSteps(List<ApprovalStep> approvalSteps) { this.approvalSteps = approvalSteps; }
}
