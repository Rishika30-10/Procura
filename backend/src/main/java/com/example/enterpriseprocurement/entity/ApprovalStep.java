package com.example.enterpriseprocurement.entity;

import com.example.enterpriseprocurement.enums.StepStatus;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "approval_steps",
    uniqueConstraints = @UniqueConstraint(name = "uq_steps_pr_level", columnNames = {"pr_id", "level_no"}))
public class ApprovalStep extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "step_id")
    private Long stepId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pr_id", nullable = false)
    private PurchaseRequisition purchaseRequisition;

    @Column(name = "level_no", nullable = false)
    private Integer levelNo;

    @Column(name = "approver_role", nullable = false, length = 30)
    private String approverRole;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approver_id", nullable = false)
    private User approver;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private StepStatus status = StepStatus.WAITING;

    @Column(name = "comments", length = 500)
    private String comments;

    @Column(name = "due_date")
    private LocalDateTime dueDate;

    @Column(name = "acted_at")
    private LocalDateTime actedAt;

    @Column(name = "reminder_sent_at")
    private LocalDateTime reminderSentAt;

    @Version
    @Column(name = "version", nullable = false)
    private Long version;

    public Long getStepId() { return stepId; }
    public void setStepId(Long stepId) { this.stepId = stepId; }
    public PurchaseRequisition getPurchaseRequisition() { return purchaseRequisition; }
    public void setPurchaseRequisition(PurchaseRequisition purchaseRequisition) { this.purchaseRequisition = purchaseRequisition; }
    public Integer getLevelNo() { return levelNo; }
    public void setLevelNo(Integer levelNo) { this.levelNo = levelNo; }
    public String getApproverRole() { return approverRole; }
    public void setApproverRole(String approverRole) { this.approverRole = approverRole; }
    public User getApprover() { return approver; }
    public void setApprover(User approver) { this.approver = approver; }
    public StepStatus getStatus() { return status; }
    public void setStatus(StepStatus status) { this.status = status; }
    public String getComments() { return comments; }
    public void setComments(String comments) { this.comments = comments; }
    public LocalDateTime getDueDate() { return dueDate; }
    public void setDueDate(LocalDateTime dueDate) { this.dueDate = dueDate; }
    public LocalDateTime getActedAt() { return actedAt; }
    public void setActedAt(LocalDateTime actedAt) { this.actedAt = actedAt; }
    public LocalDateTime getReminderSentAt() { return reminderSentAt; }
    public void setReminderSentAt(LocalDateTime reminderSentAt) { this.reminderSentAt = reminderSentAt; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }

    /** Overdue is computed, never stored: PENDING and past the due date. */
    public boolean isOverdue() {
        return status == StepStatus.PENDING && dueDate != null && dueDate.isBefore(LocalDateTime.now());
    }
}
