package com.example.enterpriseprocurement.workflow;

import com.example.enterpriseprocurement.entity.ApprovalStep;
import com.example.enterpriseprocurement.enums.StepStatus;
import com.example.enterpriseprocurement.repository.ApprovalStepRepository;
import com.example.enterpriseprocurement.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Reminds approvers whose step has passed its due date.
 *
 * Overdue is always computed from due_date (never stored), so this job only
 * records that a reminder was sent, using approval_steps.reminder_sent_at.
 */
@Component
public class OverdueApprovalJob {

    private static final Logger log = LoggerFactory.getLogger(OverdueApprovalJob.class);

    private final ApprovalStepRepository approvalStepRepository;
    private final NotificationService notificationService;

    public OverdueApprovalJob(
        ApprovalStepRepository approvalStepRepository,
        NotificationService notificationService
    ) {
        this.approvalStepRepository = approvalStepRepository;
        this.notificationService = notificationService;
    }

    @Scheduled(cron = "${app.approval.overdue-cron:0 0 8 * * *}")
    @Transactional
    public void remindOverdueApprovers() {
        LocalDateTime now = LocalDateTime.now();
        List<ApprovalStep> overdueSteps = approvalStepRepository
            .findByStatusAndDueDateBeforeAndReminderSentAtIsNull(StepStatus.PENDING, now);

        for (ApprovalStep step : overdueSteps) {
            notificationService.notify(
                step.getApprover().getUserId(),
                "Reminder: requisition " + step.getPurchaseRequisition().getPrNumber() +
                    " is awaiting your approval (level " + step.getLevelNo() + ") and is overdue.",
                "APPROVAL_OVERDUE",
                step.getPurchaseRequisition().getPrId());

            step.setReminderSentAt(now);
            approvalStepRepository.save(step);
        }

        if (!overdueSteps.isEmpty()) {
            log.info("Sent {} overdue approval reminders.", overdueSteps.size());
        }
    }
}
