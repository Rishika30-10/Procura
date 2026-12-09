package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    Page<Notification> findByUser_UserId(Long userId, Pageable pageable);
    Page<Notification> findByUser_UserIdAndIsRead(Long userId, Boolean isRead, Pageable pageable);
    long countByUser_UserIdAndIsReadFalse(Long userId);
    Optional<Notification> findByNotificationIdAndUser_UserId(Long notificationId, Long userId);

    @Modifying
    @Query("UPDATE Notification n SET n.isRead = true WHERE n.user.userId = :userId AND n.isRead = false")
    int markAllReadForUser(@Param("userId") Long userId);
}
