package com.tasktide.backend.notification;

import java.time.LocalDateTime;
import java.util.List;

public final class NotificationDtos {
    private NotificationDtos() { }

    public record Item(Long id, String type, String title, String message, String targetPath,
                       LocalDateTime createdAt, LocalDateTime readAt) { }

    public record Overview(long unreadCount, List<Item> notifications) { }
}
