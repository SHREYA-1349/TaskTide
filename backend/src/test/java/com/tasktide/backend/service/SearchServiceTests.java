package com.tasktide.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.tasktide.backend.goal.Goal;
import com.tasktide.backend.habit.Habit;
import com.tasktide.backend.repository.GoalRepository;
import com.tasktide.backend.repository.HabitRepository;
import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.task.Task;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SearchServiceTests {
    @Mock private TaskRepository tasks;
    @Mock private GoalRepository goals;
    @Mock private HabitRepository habits;
    @Mock private CurrentUserService currentUser;

    private SearchService searchService;

    @BeforeEach
    void setUp() { searchService = new SearchService(tasks, goals, habits, currentUser); }

    @Test
    void searchesTasksGoalsAndHabitsOnlyForSignedInUser() {
        Task task = new Task();
        task.setTitle("Plan sprint");
        Goal goal = new Goal();
        goal.setTitle("Sprint goal");
        Habit habit = new Habit();
        habit.setName("Daily planning");
        when(currentUser.getUserId()).thenReturn(12L);
        when(tasks.searchOwned(org.mockito.ArgumentMatchers.eq(12L), org.mockito.ArgumentMatchers.eq("sprint"), any()))
                .thenReturn(List.of(task));
        when(goals.searchOwned(org.mockito.ArgumentMatchers.eq(12L), org.mockito.ArgumentMatchers.eq("sprint"), any()))
                .thenReturn(List.of(goal));
        when(habits.searchOwned(org.mockito.ArgumentMatchers.eq(12L), org.mockito.ArgumentMatchers.eq("sprint"), any()))
                .thenReturn(List.of(habit));

        var response = searchService.search("  sprint  ");

        assertEquals("sprint", response.query());
        assertEquals(List.of("TASK", "GOAL", "HABIT"), response.results().stream().map(hit -> hit.type()).toList());
        assertEquals(List.of("/tasks", "/goals", "/goals"), response.results().stream().map(hit -> hit.targetPath()).toList());
        verify(tasks).searchOwned(org.mockito.ArgumentMatchers.eq(12L), org.mockito.ArgumentMatchers.eq("sprint"), any());
        verify(goals).searchOwned(org.mockito.ArgumentMatchers.eq(12L), org.mockito.ArgumentMatchers.eq("sprint"), any());
        verify(habits).searchOwned(org.mockito.ArgumentMatchers.eq(12L), org.mockito.ArgumentMatchers.eq("sprint"), any());
    }

    @Test
    void rejectsQueriesShorterThanTwoCharacters() {
        assertThrows(IllegalArgumentException.class, () -> searchService.search(" "));
        assertThrows(IllegalArgumentException.class, () -> searchService.search("x"));
    }

    @Test
    void rejectsQueriesLongerThanOneHundredCharacters() {
        assertThrows(IllegalArgumentException.class, () -> searchService.search("a".repeat(101)));
    }
}
