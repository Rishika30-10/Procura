package com.example.enterpriseprocurement.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "approval_rule_levels",
    uniqueConstraints = @UniqueConstraint(name = "uq_rule_levels", columnNames = {"rule_id", "level_no"}))
public class ApprovalRuleLevel extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "level_id")
    private Long levelId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rule_id", nullable = false)
    private ApprovalRule approvalRule;

    @Column(name = "level_no", nullable = false)
    private Integer levelNo;

    @Column(name = "approver_role", nullable = false, length = 30)
    private String approverRole;

    public Long getLevelId() { return levelId; }
    public void setLevelId(Long levelId) { this.levelId = levelId; }
    public ApprovalRule getApprovalRule() { return approvalRule; }
    public void setApprovalRule(ApprovalRule approvalRule) { this.approvalRule = approvalRule; }
    public Integer getLevelNo() { return levelNo; }
    public void setLevelNo(Integer levelNo) { this.levelNo = levelNo; }
    public String getApproverRole() { return approverRole; }
    public void setApproverRole(String approverRole) { this.approverRole = approverRole; }
}
