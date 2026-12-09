package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.ApprovalRuleLevel;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ApprovalRuleLevelRepository extends JpaRepository<ApprovalRuleLevel, Long> {
    List<ApprovalRuleLevel> findByApprovalRule_RuleIdOrderByLevelNoAsc(Long ruleId);
}
