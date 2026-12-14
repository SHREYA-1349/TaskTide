package com.tasktide.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import com.tasktide.backend.habit.Habit;
import com.tasktide.backend.repository.HabitCompletionRepository;
import com.tasktide.backend.repository.HabitRepository;
import com.tasktide.backend.repository.TimetableEntryRepository;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.EnumSet;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class HabitServiceTests {
    @Mock private HabitRepository habits;
    @Mock private HabitCompletionRepository completions;
    @Mock private CurrentUserService currentUser;
    @Mock private AchievementService achievements;
    @Mock private TimetableEntryRepository timetableEntries;
    @InjectMocks private HabitService habitService;

    @Test
    void updatesHabitDurationAndScheduledWeekdays() {
        Habit existing = new Habit();
        Habit updates = new Habit();
        updates.setName("Morning reading");
        updates.setDescription("");
        updates.setCategory("Learning");
        updates.setTargetDaysPerWeek(3);
        updates.setPreferredTime(LocalTime.parse("08:30"));
        updates.setEstimatedDurationMinutes(30);
        updates.setScheduledDays(EnumSet.of(DayOfWeek.MONDAY, DayOfWeek.WEDNESDAY, DayOfWeek.FRIDAY));
        updates.setActive(true);

        when(currentUser.getUserId()).thenReturn(7L);
        when(habits.findByIdAndOwner_Id(4L, 7L)).thenReturn(Optional.of(existing));
        when(habits.save(existing)).thenReturn(existing);

        Habit saved = habitService.updateHabit(4L, updates);

        assertEquals(30, saved.getEstimatedDurationMinutes());
        assertEquals(EnumSet.of(DayOfWeek.MONDAY, DayOfWeek.WEDNESDAY, DayOfWeek.FRIDAY), saved.getScheduledDays());
        assertEquals(LocalTime.parse("08:30"), saved.getPreferredTime());
    }
}
