package com.tasktide.backend.service;

import com.tasktide.backend.notification.Notification;
import com.tasktide.backend.notification.NotificationDtos;
import com.tasktide.backend.repository.NotificationRepository;
import com.tasktide.backend.user.AppUser;
import java.time.LocalDateTime;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {
    private final NotificationRepository notifications;
    private final CurrentUserService currentUser;

    public NotificationService(NotificationRepository notifications, CurrentUserService currentUser) {
        this.notifications = notifications;
        this.currentUser = currentUser;
    }

    @Transactional
    public void create(AppUser recipient, String type, String title, String message, String targetPath) {
        notifications.save(new Notification(recipient, type, title, message, targetPath));
    }

    @Transactional(readOnly = true)
    public NotificationDtos.Overview listMine() {
        Long userId = currentUser.getUserId();
        return new NotificationDtos.Overview(
                notifications.countByRecipient_IdAndReadAtIsNull(userId),
                notifications.findTop50ByRecipient_IdOrderByCreatedAtDesc(userId).stream()
                        .map(this::toItem).toList());
    }

    @Transactional
    public NotificationDtos.Item markRead(Long notificationId) {
        Long userId = currentUser.getUserId();
        Notification notification = notifications.findByIdAndRecipient_Id(notificationId, userId)
                .orElseThrow(() -> new NotificationNotFoundException(notificationId));
        notification.markRead(LocalDateTime.now());
        return toItem(notification);
    }

    @Transactional
    public void markAllRead() {
        notifications.markAllRead(currentUser.getUserId(), LocalDateTime.now());
    }

    private NotificationDtos.Item toItem(Notification item) {
        return new NotificationDtos.Item(item.getId(), item.getType(), item.getTitle(), item.getMessage(),
                item.getTargetPath(), item.getCreatedAt(), item.getReadAt());
    }
}
