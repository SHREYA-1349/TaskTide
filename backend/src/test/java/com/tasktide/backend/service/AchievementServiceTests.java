package com.tasktide.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.tasktide.backend.achievement.XpLedgerEntry;
import com.tasktide.backend.achievement.XpSourceType;
import com.tasktide.backend.repository.AchievementUnlockRepository;
import com.tasktide.backend.repository.XpLedgerRepository;
import com.tasktide.backend.user.AppUser;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AchievementServiceTests {
    @Mock private XpLedgerRepository ledger;
    @Mock private AchievementUnlockRepository unlocks;
    @Mock private CurrentUserService currentUser;
    @Mock private NotificationService notifications;
    @Mock private AppUser owner;
    @InjectMocks private AchievementService achievements;

    @Test
    void taskAwardStoresTenXpAndEvaluatesUnlocks() {
        when(owner.getId()).thenReturn(8L);
        when(ledger.existsByOwner_IdAndSourceTypeAndSourceId(8L, XpSourceType.TASK_COMPLETION, 41L)).thenReturn(false);
        when(ledger.findByOwner_IdOrderByAwardedAtAsc(8L)).thenReturn(List.of());
        LocalDate date = LocalDate.of(2026, 12, 3);
        achievements.awardTaskCompletion(owner, 41L, date);

        ArgumentCaptor<XpLedgerEntry> entry = ArgumentCaptor.forClass(XpLedgerEntry.class);
        verify(ledger).save(entry.capture());
        assertEquals(10, entry.getValue().getXpAmount());
        assertEquals(date, entry.getValue().getActivityDate());
        assertEquals(XpSourceType.TASK_COMPLETION, entry.getValue().getSourceType());
    }

    @Test
    void repeatedAwardForTheSameSourceDoesNotCreateAnotherLedgerEntry() {
        when(owner.getId()).thenReturn(8L);
        when(ledger.existsByOwner_IdAndSourceTypeAndSourceId(8L, XpSourceType.HABIT_COMPLETION, 41L)).thenReturn(true);

        achievements.awardHabitCompletion(owner, 41L, LocalDate.of(2026, 12, 3));

        verify(ledger, never()).save(any(XpLedgerEntry.class));
        verify(unlocks, never()).save(any());
    }
}
