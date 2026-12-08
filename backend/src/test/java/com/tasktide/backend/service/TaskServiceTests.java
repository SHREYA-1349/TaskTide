package com.tasktide.backend.service;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;

import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.repository.GoalRepository;
import com.tasktide.backend.goal.Goal;
import com.tasktide.backend.repository.TimetableEntryRepository;
import com.tasktide.backend.task.Task;
import com.tasktide.backend.user.AppUser;
import java.time.LocalDateTime;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class TaskServiceTests {
    @Mock private TaskRepository taskRepository;
    @Mock private GoalRepository goalRepository;
    @Mock private TimetableEntryRepository timetableEntries;
    @Mock private CurrentUserService currentUser;
    @Mock private AchievementService achievements;
    @Mock private AppUser authenticatedUser;
    @InjectMocks private TaskService taskService;

    @Test
    void completingTaskRecordsTimestamp() {
        Task existing = task("TODO");
        when(currentUser.getUserId()).thenReturn(7L);
        when(currentUser.getUser()).thenReturn(authenticatedUser);
        when(taskRepository.findByIdAndOwner_Id(11L, 7L)).thenReturn(Optional.of(existing));
        when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Task updated = task("COMPLETED");
        Task result = taskService.updateTask(11L, updated);

        assertNotNull(result.getCompletedAt());
        verify(achievements).awardTaskCompletion(authenticatedUser, null, result.getCompletedAt().toLocalDate());
    }

    @Test
    void reopeningTaskClearsCompletionTimestamp() {
        Task existing = task("COMPLETED");
        existing.setCompletedAt(LocalDateTime.parse("2026-12-01T12:00:00"));
        when(currentUser.getUserId()).thenReturn(7L);
        when(taskRepository.findByIdAndOwner_Id(11L, 7L)).thenReturn(Optional.of(existing));
        when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Task result = taskService.updateTask(11L, task("TODO"));

        assertNull(result.getCompletedAt());
        verify(achievements, never()).awardTaskCompletion(any(), any(), any());
    }

    @Test
    void editingAlreadyCompletedTaskPreservesItsCompletionTimestamp() {
        LocalDateTime completedAt = LocalDateTime.parse("2026-12-01T12:00:00");
        Task existing = task("COMPLETED");
        existing.setCompletedAt(completedAt);
        when(currentUser.getUserId()).thenReturn(7L);
        when(taskRepository.findByIdAndOwner_Id(11L, 7L)).thenReturn(Optional.of(existing));
        when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Task result = taskService.updateTask(11L, task("COMPLETED"));

        assertEquals(completedAt, result.getCompletedAt());
    }

    @Test
    void linksTaskOnlyToAGoalOwnedByTheSignedInUser() {
        Task task = task("TODO");
        Goal goal = new Goal();
        when(currentUser.getUserId()).thenReturn(7L);
        when(taskRepository.findByIdAndOwner_Id(11L, 7L)).thenReturn(Optional.of(task));
        when(goalRepository.findByIdAndOwner_Id(4L, 7L)).thenReturn(Optional.of(goal));
        when(taskRepository.save(task)).thenReturn(task);

        Task linked = taskService.linkGoal(11L, 4L);

        assertEquals(goal, linked.getGoal());
        verify(taskRepository).save(task);
    }

    @Test
    void unlinkingTaskClearsItsGoal() {
        Task task = task("TODO");
        task.setGoal(new Goal());
        when(currentUser.getUserId()).thenReturn(7L);
        when(taskRepository.findByIdAndOwner_Id(11L, 7L)).thenReturn(Optional.of(task));
        when(taskRepository.save(task)).thenReturn(task);

        Task unlinked = taskService.unlinkGoal(11L);

        assertNull(unlinked.getGoal());
        verify(taskRepository).save(task);
    }

    private Task task(String status) {
        Task task = new Task();
        task.setTitle("Analytics source task");
        task.setDescription("");
        task.setPriority("MEDIUM");
        task.setStatus(status);
        return task;
    }
}
