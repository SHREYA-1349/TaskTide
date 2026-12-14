package com.tasktide.backend.timetable;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public final class TimetableDtos {
    private TimetableDtos() { }

    public record SettingsRequest(
            @NotNull LocalTime workdayStart,
            @NotNull LocalTime workdayEnd,
            @Min(30) @Max(720) int dailyFocusLimitMinutes,
            @Min(0) @Max(60) int breakMinutes) { }

    public record SettingsResponse(LocalTime workdayStart, LocalTime workdayEnd,
                                   int dailyFocusLimitMinutes, int breakMinutes) { }

    public record CommitmentRequest(@NotNull LocalDate scheduleDate,
                                    @NotBlank @Size(max = 150) String title,
                                    @NotNull LocalTime startTime,
                                    @NotNull LocalTime endTime) { }

    public record TimeChangeRequest(@NotNull LocalTime startTime, @NotNull LocalTime endTime) { }

    public record EntryResponse(Long id, Long taskId, Long goalId, Long habitId, String goalTitle,
                                String title, LocalDate scheduleDate,
                                LocalTime startTime, LocalTime endTime, String entryType, boolean locked) { }

    public record UnscheduledTask(Long taskId, String title, Integer estimatedDurationMinutes,
                                  String reason) { }

    public record UnscheduledHabit(Long habitId, String title, String reason) { }

    public record DayResponse(LocalDate date, SettingsResponse settings,
                              List<EntryResponse> entries, List<UnscheduledTask> unscheduledTasks,
                              List<UnscheduledHabit> unscheduledHabits,
                              int scheduledFocusMinutes) { }
}
