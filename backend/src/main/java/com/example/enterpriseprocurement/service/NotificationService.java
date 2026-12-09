package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.entity.Notification;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.repository.NotificationRepository;
import com.example.enterpriseprocurement.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Centralized notification service. Modules must not create notifications directly.
 */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void notify(Long userId, String message, String entityName, Long entityId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        Notification notification = new Notification();
        notification.setUser(user);
        notification.setMessage(message.length() > 500 ? message.substring(0, 500) : message);
        notification.setEntityName(entityName);
        notification.setEntityId(entityId);
        notification.setIsRead(false);

        notificationRepository.save(notification);
        log.debug("Notification created for user {} — {} #{}", userId, entityName, entityId);
    }

    @Transactional
    public void notifyApprovalRequired(Long approverId, String prNumber, Long prId) {
        notify(approverId,
            "Requisition " + prNumber + " requires your approval.",
            AppConstants.NOTIF_APPROVAL_REQUIRED, prId);
    }

    @Transactional
    public void notifyPrApproved(Long requesterId, String prNumber, Long prId) {
        notify(requesterId,
            "Your requisition " + prNumber + " has been fully approved.",
            AppConstants.NOTIF_PR_APPROVED, prId);
    }

    @Transactional
    public void notifyPrRejected(Long requesterId, String prNumber, Long prId, String reason) {
        notify(requesterId,
            "Your requisition " + prNumber + " has been rejected. Reason: " + reason,
            AppConstants.NOTIF_PR_REJECTED, prId);
    }

    @Transactional(readOnly = true)
    public Page<Notification> getMyNotifications(Long userId, Boolean unreadOnly, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, AppConstants.MAX_PAGE_SIZE),
            Sort.by(Sort.Direction.DESC, "createdAt"));
        if (Boolean.TRUE.equals(unreadOnly)) {
            return notificationRepository.findByUser_UserIdAndIsRead(userId, false, pageable);
        }
        return notificationRepository.findByUser_UserId(userId, pageable);
    }

    @Transactional
    public void markRead(Long notificationId, Long userId) {
        Notification notification = notificationRepository
            .findByNotificationIdAndUser_UserId(notificationId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Notification", notificationId));
        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public int markAllRead(Long userId) {
        return notificationRepository.markAllReadForUser(userId);
    }

    @Transactional(readOnly = true)
    public long countUnread(Long userId) {
        return notificationRepository.countByUser_UserIdAndIsReadFalse(userId);
    }
}
