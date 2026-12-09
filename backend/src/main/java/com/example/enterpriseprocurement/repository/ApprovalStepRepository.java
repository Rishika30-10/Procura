package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.ApprovalStep;
import com.example.enterpriseprocurement.enums.StepStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ApprovalStepRepository extends JpaRepository<ApprovalStep, Long> {
    List<ApprovalStep> findByPurchaseRequisition_PrIdOrderByLevelNoAsc(Long prId);

    Optional<ApprovalStep> findByPurchaseRequisition_PrIdAndLevelNo(Long prId, Integer levelNo);

    Page<ApprovalStep> findByApprover_UserIdAndStatus(Long approverId, StepStatus status, Pageable pageable);

    Page<ApprovalStep> findByApprover_UserIdAndStatusIn(Long approverId, Collection<StepStatus> statuses, Pageable pageable);

    long countByApprover_UserIdAndStatus(Long approverId, StepStatus status);

    /** Overdue is computed live: PENDING steps whose due date has passed. */
    List<ApprovalStep> findByStatusAndDueDateBefore(StepStatus status, LocalDateTime moment);

    /** Overdue steps that have not been reminded yet (used by the scheduled job). */
    List<ApprovalStep> findByStatusAndDueDateBeforeAndReminderSentAtIsNull(StepStatus status, LocalDateTime moment);

    @Query("SELECT COUNT(s) FROM ApprovalStep s WHERE s.approver.userId = :approverId " +
           "AND s.status = com.example.enterpriseprocurement.enums.StepStatus.PENDING " +
           "AND s.dueDate < :now")
    long countOverdueByApprover(@Param("approverId") Long approverId, @Param("now") LocalDateTime now);

    /** True when the user is the assigned approver on any step of the requisition. */
    boolean existsByPurchaseRequisition_PrIdAndApprover_UserId(Long prId, Long approverId);
}
