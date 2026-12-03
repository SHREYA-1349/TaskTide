package com.tasktide.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import com.tasktide.backend.repository.GoalRepository;
import com.tasktide.backend.repository.HabitCompletionRepository;
import com.tasktide.backend.repository.HabitRepository;
import com.tasktide.backend.repository.KeyResultRepository;
import com.tasktide.backend.repository.ProjectRepository;
import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.task.Task;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AnalyticsServiceTests {
    @Mock private TaskRepository tasks;
    @Mock private ProjectRepository projects;
    @Mock private GoalRepository goals;
    @Mock private KeyResultRepository keyResults;
    @Mock private HabitRepository habits;
    @Mock private HabitCompletionRepository habitCompletions;
    @Mock private CurrentUserService currentUser;

    private AnalyticsService analyticsService;

    @BeforeEach
    void setUp() {
        analyticsService = new AnalyticsService(tasks, projects, goals, keyResults, habits,
                habitCompletions, currentUser);
    }

    @Test
    void summaryAggregatesOnlyTheSignedInUsersRecordsForTheRequestedDates() {
        LocalDate from = LocalDate.parse("2026-12-01");
        LocalDate to = LocalDate.parse("2026-12-03");
        Task completed = task("COMPLETED", "MEDIUM", LocalDate.parse("2026-12-01"), 45);
        completed.setCompletedAt(LocalDateTime.parse("2026-12-02T10:30:00"));
        Task overdue = task("TODO", "HIGH", LocalDate.parse("2026-12-02"), null);

        when(currentUser.getUserId()).thenReturn(7L);
        when(tasks.findByOwner_Id(7L)).thenReturn(List.of(completed, overdue));
        when(projects.findByOwner_Id(7L)).thenReturn(List.of());
        when(goals.findByOwner_Id(7L)).thenReturn(List.of());
        when(habits.findByOwner_Id(7L)).thenReturn(List.of());
        when(habitCompletions.findByHabit_Owner_IdAndCompletionDateBetween(7L, from, to)).thenReturn(List.of());

        var summary = analyticsService.summary(from, to);

        assertEquals(2, summary.tasks().total());
        assertEquals(1, summary.tasks().open());
        assertEquals(1, summary.tasks().completed());
        assertEquals(1, summary.tasks().overdueOpen());
        assertEquals(50, summary.tasks().completionRatePercent());
        assertEquals(1, summary.tasks().completedInRange());
        assertEquals(45, summary.tasks().estimatedMinutesCompletedInRange());
        assertEquals(1, summary.dailyActivity().get(1).taskCompletions());
        assertEquals(45, summary.dailyActivity().get(1).estimatedMinutesCompleted());
        assertEquals(1, summary.priorities().get(0).open());
        assertEquals("Personal tasks", summary.projects().get(0).projectName());
        assertEquals(0, summary.completedTasksWithoutTimestamp());
    }

    @Test
    void summaryRejectsReversedDateRanges() {
        assertThrows(IllegalArgumentException.class,
                () -> analyticsService.summary(LocalDate.parse("2026-12-04"), LocalDate.parse("2026-12-03")));
    }

    private Task task(String status, String priority, LocalDate dueDate, Integer estimateMinutes) {
        Task task = new Task();
        task.setTitle("Analytics source task");
        task.setDescription("");
        task.setStatus(status);
        task.setPriority(priority);
        task.setDueDate(dueDate);
        if (estimateMinutes != null) task.setEstimatedDurationMinutes(estimateMinutes);
        return task;
    }
}
