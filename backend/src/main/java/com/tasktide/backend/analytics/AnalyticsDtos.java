package com.tasktide.backend.analytics;

import java.time.LocalDate;
import java.util.List;

public final class AnalyticsDtos {
    private AnalyticsDtos() { }

    public record SummaryResponse(
            LocalDate from,
            LocalDate to,
            TaskMetrics tasks,
            List<DailyActivity> dailyActivity,
            List<PriorityMetric> priorities,
            List<ProjectMetric> projects,
            HabitMetrics habits,
            GoalMetrics goals,
            int completedTasksWithoutTimestamp) { }

    public record TaskMetrics(
            int total,
            int open,
            int completed,
            int overdueOpen,
            int completionRatePercent,
            int completedInRange,
            int estimatedMinutesCompletedInRange) { }

    public record DailyActivity(
            LocalDate date,
            int taskCompletions,
            int estimatedMinutesCompleted,
            int habitCompletions) { }

    public record PriorityMetric(String priority, int total, int open, int completed) { }

    public record ProjectMetric(
            Long projectId,
            String projectName,
            String category,
            int totalTasks,
            int openTasks,
            int completedTasks,
            int completedEstimatedMinutes) { }

    public record HabitMetrics(int active, int completionsInRange, int daysWithCompletions) { }

    public record GoalMetrics(int active, int completed, int keyResults, int achievedKeyResults,
                              int averageKeyResultProgressPercent) { }
}
