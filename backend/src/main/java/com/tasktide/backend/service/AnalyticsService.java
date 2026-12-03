package com.tasktide.backend.service;

import com.tasktide.backend.analytics.AnalyticsDtos;
import com.tasktide.backend.goal.Goal;
import com.tasktide.backend.goal.KeyResult;
import com.tasktide.backend.habit.Habit;
import com.tasktide.backend.habit.HabitCompletion;
import com.tasktide.backend.project.Project;
import com.tasktide.backend.repository.GoalRepository;
import com.tasktide.backend.repository.HabitCompletionRepository;
import com.tasktide.backend.repository.HabitRepository;
import com.tasktide.backend.repository.KeyResultRepository;
import com.tasktide.backend.repository.ProjectRepository;
import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.task.Task;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AnalyticsService {
    private static final List<String> PRIORITY_ORDER = List.of("HIGH", "MEDIUM", "LOW");

    private final TaskRepository tasks;
    private final ProjectRepository projects;
    private final GoalRepository goals;
    private final KeyResultRepository keyResults;
    private final HabitRepository habits;
    private final HabitCompletionRepository habitCompletions;
    private final CurrentUserService currentUser;

    public AnalyticsService(TaskRepository tasks, ProjectRepository projects, GoalRepository goals,
                           KeyResultRepository keyResults,
                           HabitRepository habits, HabitCompletionRepository habitCompletions,
                           CurrentUserService currentUser) {
        this.tasks = tasks;
        this.projects = projects;
        this.goals = goals;
        this.keyResults = keyResults;
        this.habits = habits;
        this.habitCompletions = habitCompletions;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public AnalyticsDtos.SummaryResponse summary(LocalDate from, LocalDate to) {
        if (from == null || to == null || from.isAfter(to)) {
            throw new IllegalArgumentException("The start date must be on or before the end date.");
        }
        if (from.plusDays(365).isBefore(to)) {
            throw new IllegalArgumentException("The analytics date range cannot exceed 366 days.");
        }

        Long ownerId = currentUser.getUserId();
        List<Task> userTasks = tasks.findByOwner_Id(ownerId);
        List<Project> userProjects = projects.findByOwner_Id(ownerId);
        List<Goal> userGoals = goals.findByOwner_Id(ownerId);
        List<Habit> userHabits = habits.findByOwner_Id(ownerId);
        List<HabitCompletion> completions = habitCompletions
                .findByHabit_Owner_IdAndCompletionDateBetween(ownerId, from, to);

        Map<LocalDate, DailyAccumulator> daily = new LinkedHashMap<>();
        for (LocalDate date = from; !date.isAfter(to); date = date.plusDays(1)) {
            daily.put(date, new DailyAccumulator());
        }

        int completed = 0;
        int open = 0;
        int overdueOpen = 0;
        int completedInRange = 0;
        int estimatedMinutesCompletedInRange = 0;
        int completedWithoutTimestamp = 0;
        Map<String, PriorityAccumulator> priorityTotals = new LinkedHashMap<>();
        PRIORITY_ORDER.forEach(priority -> priorityTotals.put(priority, new PriorityAccumulator()));

        Map<Long, Project> projectById = new LinkedHashMap<>();
        userProjects.forEach(project -> projectById.put(project.getId(), project));
        Map<Long, ProjectAccumulator> projectTotals = new LinkedHashMap<>();
        ProjectAccumulator personalTasks = new ProjectAccumulator(null, "Personal tasks", "Personal");

        for (Task task : userTasks) {
            boolean isCompleted = "COMPLETED".equals(task.getStatus());
            if (isCompleted) {
                completed++;
                if (task.getCompletedAt() == null) {
                    completedWithoutTimestamp++;
                } else {
                    LocalDate completionDate = task.getCompletedAt().toLocalDate();
                    if (!completionDate.isBefore(from) && !completionDate.isAfter(to)) {
                        completedInRange++;
                        int estimate = task.getEstimatedDurationMinutes() == null ? 0 : task.getEstimatedDurationMinutes();
                        estimatedMinutesCompletedInRange += estimate;
                        DailyAccumulator day = daily.get(completionDate);
                        day.taskCompletions++;
                        day.estimatedMinutesCompleted += estimate;
                    }
                }
            } else {
                open++;
                if (task.getDueDate() != null && task.getDueDate().isBefore(to)) {
                    overdueOpen++;
                }
            }

            String priority = task.getPriority() == null ? "MEDIUM" : task.getPriority();
            PriorityAccumulator priorityAccumulator = priorityTotals.computeIfAbsent(priority, key -> new PriorityAccumulator());
            priorityAccumulator.total++;
            if (isCompleted) priorityAccumulator.completed++;
            else priorityAccumulator.open++;

            Long projectId = task.getProjectId();
            if (projectId == null) {
                personalTasks.add(task, isCompleted);
            } else {
                Project project = projectById.get(projectId);
                if (project != null) {
                    projectTotals.computeIfAbsent(projectId,
                            key -> new ProjectAccumulator(projectId, project.getName(), project.getCategory()))
                            .add(task, isCompleted);
                }
            }
        }

        for (HabitCompletion completion : completions) {
            DailyAccumulator day = daily.get(completion.getCompletionDate());
            if (day != null) day.habitCompletions++;
        }

        List<AnalyticsDtos.DailyActivity> dailyActivity = daily.entrySet().stream()
                .map(entry -> new AnalyticsDtos.DailyActivity(entry.getKey(), entry.getValue().taskCompletions,
                        entry.getValue().estimatedMinutesCompleted, entry.getValue().habitCompletions))
                .toList();
        List<AnalyticsDtos.PriorityMetric> priorityMetrics = priorityTotals.entrySet().stream()
                .map(entry -> new AnalyticsDtos.PriorityMetric(entry.getKey(), entry.getValue().total,
                        entry.getValue().open, entry.getValue().completed))
                .toList();
        List<AnalyticsDtos.ProjectMetric> projectMetrics = new ArrayList<>();
        projectTotals.values().forEach(value -> projectMetrics.add(value.toMetric()));
        if (personalTasks.totalTasks > 0) projectMetrics.add(personalTasks.toMetric());

        int taskCount = userTasks.size();
        int completionRate = taskCount == 0 ? 0 : Math.round(completed * 100.0f / taskCount);
        int completionCount = completions.size();
        int daysWithCompletions = (int) completions.stream().map(HabitCompletion::getCompletionDate).distinct().count();
        int activeHabits = (int) userHabits.stream().filter(Habit::isActive).count();
        int activeGoals = (int) userGoals.stream().filter(goal -> !"COMPLETED".equals(goal.getStatus())).count();
        int completedGoals = userGoals.size() - activeGoals;
        int keyResultCount = 0;
        int achievedKeyResultCount = 0;
        double keyResultProgressTotal = 0;
        for (Goal goal : userGoals) {
            for (KeyResult keyResult : keyResults.findByGoal_IdOrderByIdAsc(goal.getId())) {
                keyResultCount++;
                double progress = keyResult.getCurrentValue().doubleValue() / keyResult.getTargetValue().doubleValue();
                if (progress >= 1) achievedKeyResultCount++;
                keyResultProgressTotal += Math.min(progress, 1.0);
            }
        }
        int keyResultProgressPercent = keyResultCount == 0 ? 0 : (int) Math.round(keyResultProgressTotal * 100 / keyResultCount);

        return new AnalyticsDtos.SummaryResponse(from, to,
                new AnalyticsDtos.TaskMetrics(taskCount, open, completed, overdueOpen, completionRate,
                        completedInRange, estimatedMinutesCompletedInRange),
                dailyActivity, priorityMetrics, projectMetrics,
                new AnalyticsDtos.HabitMetrics(activeHabits, completionCount, daysWithCompletions),
                new AnalyticsDtos.GoalMetrics(activeGoals, completedGoals, keyResultCount,
                        achievedKeyResultCount, keyResultProgressPercent),
                completedWithoutTimestamp);
    }

    private static final class DailyAccumulator {
        private int taskCompletions;
        private int estimatedMinutesCompleted;
        private int habitCompletions;
    }

    private static final class PriorityAccumulator {
        private int total;
        private int open;
        private int completed;
    }

    private static final class ProjectAccumulator {
        private final Long projectId;
        private final String projectName;
        private final String category;
        private int totalTasks;
        private int openTasks;
        private int completedTasks;
        private int completedEstimatedMinutes;

        private ProjectAccumulator(Long projectId, String projectName, String category) {
            this.projectId = projectId;
            this.projectName = projectName;
            this.category = category;
        }

        private void add(Task task, boolean completed) {
            totalTasks++;
            if (completed) {
                completedTasks++;
                if (task.getEstimatedDurationMinutes() != null) completedEstimatedMinutes += task.getEstimatedDurationMinutes();
            } else {
                openTasks++;
            }
        }

        private AnalyticsDtos.ProjectMetric toMetric() {
            return new AnalyticsDtos.ProjectMetric(projectId, projectName, category, totalTasks, openTasks,
                    completedTasks, completedEstimatedMinutes);
        }
    }
}
