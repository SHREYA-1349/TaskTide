package com.tasktide.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.tasktide.backend.goal.Goal;
import com.tasktide.backend.habit.Habit;
import com.tasktide.backend.repository.HabitRepository;
import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.repository.TimetableEntryRepository;
import com.tasktide.backend.repository.TimetableSettingsRepository;
import com.tasktide.backend.task.Task;
import com.tasktide.backend.timetable.TimetableEntry;
import com.tasktide.backend.timetable.TimetableSettings;
import com.tasktide.backend.user.AppUser;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class TimetableServiceTests {
    private static final Long OWNER_ID = 7L;
    private static final LocalDate MONDAY = LocalDate.parse("2026-12-07");

    @Mock private TaskRepository tasks;
    @Mock private TimetableEntryRepository entries;
    @Mock private TimetableSettingsRepository settingsRepository;
    @Mock private CurrentUserService currentUser;
    @Mock private HabitRepository habits;

    private TimetableService timetableService;
    private List<TimetableEntry> storedEntries;
    private AppUser owner;
    private TimetableSettings settings;

    @BeforeEach
    void setUp() {
        owner = mock(AppUser.class);
        when(owner.getId()).thenReturn(OWNER_ID);
        settings = new TimetableSettings(owner);
        storedEntries = new ArrayList<>();
        timetableService = new TimetableService(tasks, entries, settingsRepository, currentUser, habits);
        when(currentUser.getUserId()).thenReturn(OWNER_ID);
        when(settingsRepository.findByOwner_Id(OWNER_ID)).thenReturn(Optional.of(settings));
        when(entries.findByOwner_IdAndScheduleDateOrderByStartTimeAsc(OWNER_ID, MONDAY))
                .thenAnswer(invocation -> storedEntries.stream()
                        .sorted(Comparator.comparing(TimetableEntry::getStartTime)).toList());
    }

    @Test
    void reservesScheduledHabitTimeAndFitsGoalLinkedTaskAroundIt() {
        when(currentUser.getUser()).thenReturn(owner);
        when(entries.save(org.mockito.ArgumentMatchers.any(TimetableEntry.class))).thenAnswer(invocation -> {
            TimetableEntry entry = invocation.getArgument(0);
            storedEntries.add(entry);
            return entry;
        });
        Goal goal = mock(Goal.class);
        when(goal.getId()).thenReturn(25L);
        when(goal.getTitle()).thenReturn("Finish capstone");
        Task task = new Task();
        task.setId(31L);
        task.setTitle("Write project section");
        task.setStatus("TODO");
        task.setPriority("HIGH");
        task.setEstimatedDurationMinutes(30);
        task.setGoal(goal);
        when(tasks.findByOwner_Id(OWNER_ID)).thenReturn(List.of(task));

        Habit habit = new Habit();
        habit.setName("Morning reading");
        habit.setActive(true);
        habit.setScheduledDays(Set.of(DayOfWeek.MONDAY));
        habit.setPreferredTime(LocalTime.of(9, 0));
        habit.setEstimatedDurationMinutes(60);
        when(habits.findByOwner_Id(OWNER_ID)).thenReturn(List.of(habit));

        var result = timetableService.generate(MONDAY);

        var habitEntry = result.entries().stream().filter(entry -> "HABIT".equals(entry.entryType())).findFirst().orElseThrow();
        var taskEntry = result.entries().stream().filter(entry -> "TASK".equals(entry.entryType())).findFirst().orElseThrow();
        assertEquals(LocalTime.of(9, 0), habitEntry.startTime());
        assertEquals(LocalTime.of(10, 0), habitEntry.endTime());
        assertEquals(25L, taskEntry.goalId());
        assertEquals("Finish capstone", taskEntry.goalTitle());
        assertFalse(taskEntry.startTime().isBefore(habitEntry.endTime()) && taskEntry.endTime().isAfter(habitEntry.startTime()));
        assertTrue(result.unscheduledHabits().isEmpty());
    }

    @Test
    void doesNotWrapAnOversizedTaskPastMidnight() {
        settings.setWorkdayStart(LocalTime.of(20, 0));
        settings.setWorkdayEnd(LocalTime.of(23, 0));
        settings.setDailyFocusLimitMinutes(420);
        Task task = new Task();
        task.setId(42L);
        task.setTitle("Long task");
        task.setStatus("TODO");
        task.setEstimatedDurationMinutes(300);
        when(tasks.findByOwner_Id(OWNER_ID)).thenReturn(List.of(task));

        var result = timetableService.generate(MONDAY);

        assertTrue(result.entries().isEmpty());
        assertEquals(42L, result.unscheduledTasks().getFirst().taskId());
    }

    @Test
    void explainsHabitThatConflictsWithAFixedCommitment() {
        TimetableEntry fixed = new TimetableEntry();
        fixed.setScheduleDate(MONDAY);
        fixed.setStartTime(LocalTime.of(8, 0));
        fixed.setEndTime(LocalTime.of(9, 0));
        fixed.setEntryType("FIXED");
        fixed.setTitle("Class");
        fixed.setGenerated(false);
        fixed.setOwner(owner);
        storedEntries.add(fixed);

        Habit habit = new Habit();
        habit.setName("Morning reading");
        habit.setActive(true);
        habit.setScheduledDays(Set.of(DayOfWeek.MONDAY));
        habit.setPreferredTime(LocalTime.of(8, 30));
        habit.setEstimatedDurationMinutes(30);
        when(habits.findByOwner_Id(OWNER_ID)).thenReturn(List.of(habit));

        var result = timetableService.generate(MONDAY);

        assertEquals(1, result.unscheduledHabits().size());
        assertTrue(result.unscheduledHabits().getFirst().reason().contains("overlaps"));
        assertTrue(result.entries().stream().noneMatch(entry -> "HABIT".equals(entry.entryType())));
    }
}
