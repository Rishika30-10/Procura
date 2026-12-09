package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.ApprovalRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;

public interface ApprovalRuleRepository extends JpaRepository<ApprovalRule, Long> {
    List<ApprovalRule> findByIsActiveTrueOrderByMinAmountAsc();

    boolean existsByName(String name);

    @Query("SELECT DISTINCT ar FROM ApprovalRule ar LEFT JOIN FETCH ar.levels WHERE ar.isActive = true " +
           "AND ar.minAmount <= :amount AND ar.maxAmount >= :amount")
    List<ApprovalRule> findActiveRulesForAmount(@Param("amount") BigDecimal amount);
}
