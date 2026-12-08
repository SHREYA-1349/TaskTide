package com.tasktide.backend.service;

import com.tasktide.backend.goal.Goal;
import com.tasktide.backend.habit.Habit;
import com.tasktide.backend.repository.GoalRepository;
import com.tasktide.backend.repository.HabitRepository;
import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.search.SearchDtos;
import com.tasktide.backend.task.Task;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SearchService {
    private static final int MAX_RESULTS_PER_TYPE = 10;

    private final TaskRepository tasks;
    private final GoalRepository goals;
    private final HabitRepository habits;
    private final CurrentUserService currentUser;

    public SearchService(TaskRepository tasks, GoalRepository goals, HabitRepository habits,
                         CurrentUserService currentUser) {
        this.tasks = tasks;
        this.goals = goals;
        this.habits = habits;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public SearchDtos.Results search(String rawQuery) {
        String query = rawQuery == null ? "" : rawQuery.trim();
        if (query.length() < 2) throw new IllegalArgumentException("Search text must contain at least 2 characters.");
        if (query.length() > 100) throw new IllegalArgumentException("Search text cannot exceed 100 characters.");

        Long ownerId = currentUser.getUserId();
        PageRequest limit = PageRequest.of(0, MAX_RESULTS_PER_TYPE);
        List<SearchDtos.Hit> results = new ArrayList<>();
        tasks.searchOwned(ownerId, query, limit).stream().map(this::taskHit).forEach(results::add);
        goals.searchOwned(ownerId, query, limit).stream().map(this::goalHit).forEach(results::add);
        habits.searchOwned(ownerId, query, limit).stream().map(this::habitHit).forEach(results::add);
        return new SearchDtos.Results(query, List.copyOf(results));
    }

    private SearchDtos.Hit taskHit(Task task) {
        return new SearchDtos.Hit("TASK", task.getId(), task.getTitle(), task.getDescription(), "/tasks");
    }

    private SearchDtos.Hit goalHit(Goal goal) {
        return new SearchDtos.Hit("GOAL", goal.getId(), goal.getTitle(), goal.getDescription(), "/goals");
    }

    private SearchDtos.Hit habitHit(Habit habit) {
        return new SearchDtos.Hit("HABIT", habit.getId(), habit.getName(), habit.getDescription(), "/goals");
    }
}
