package com.tasktide.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.tasktide.backend.notification.Notification;
import com.tasktide.backend.notification.NotificationDtos;
import com.tasktide.backend.repository.NotificationRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTests {
    @Mock private NotificationRepository notifications;
    @Mock private CurrentUserService currentUser;
    @Mock private Notification notification;
    @InjectMocks private NotificationService service;

    @Test
    void listReturnsOnlyCurrentUsersRowsAndUnreadCount() {
        when(currentUser.getUserId()).thenReturn(17L);
        when(notifications.countByRecipient_IdAndReadAtIsNull(17L)).thenReturn(2L);
        when(notifications.findTop50ByRecipient_IdOrderByCreatedAtDesc(17L)).thenReturn(List.of());

        NotificationDtos.Overview result = service.listMine();

        assertEquals(2L, result.unreadCount());
        assertEquals(List.of(), result.notifications());
        verify(notifications).findTop50ByRecipient_IdOrderByCreatedAtDesc(17L);
    }

    @Test
    void markReadLooksUpNotificationWithinCurrentUsersScope() {
        when(currentUser.getUserId()).thenReturn(17L);
        when(notifications.findByIdAndRecipient_Id(9L, 17L)).thenReturn(Optional.of(notification));
        when(notification.getId()).thenReturn(9L);
        when(notification.getType()).thenReturn("TEAM_WORK_ASSIGNED");
        when(notification.getTitle()).thenReturn("Team work assigned");
        when(notification.getMessage()).thenReturn("You were assigned a work item.");
        when(notification.getTargetPath()).thenReturn("/teams");
        when(notification.getCreatedAt()).thenReturn(LocalDateTime.of(2026, 12, 7, 10, 0));
        when(notification.getReadAt()).thenReturn(LocalDateTime.of(2026, 12, 7, 10, 5));

        NotificationDtos.Item result = service.markRead(9L);

        assertEquals(9L, result.id());
        verify(notifications).findByIdAndRecipient_Id(9L, 17L);
    }

    @Test
    void markReadHidesAnotherUsersNotificationAsNotFound() {
        when(currentUser.getUserId()).thenReturn(17L);
        when(notifications.findByIdAndRecipient_Id(9L, 17L)).thenReturn(Optional.empty());

        assertThrows(NotificationNotFoundException.class, () -> service.markRead(9L));
    }
}
