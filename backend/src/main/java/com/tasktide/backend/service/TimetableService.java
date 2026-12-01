package com.tasktide.backend.service;

import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.repository.TimetableEntryRepository;
import com.tasktide.backend.repository.TimetableSettingsRepository;
import com.tasktide.backend.task.Task;
import com.tasktide.backend.timetable.TimetableDtos;
import com.tasktide.backend.timetable.TimetableEntry;
import com.tasktide.backend.timetable.TimetableSettings;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TimetableService {
    private final TaskRepository tasks;
    private final TimetableEntryRepository entries;
    private final TimetableSettingsRepository settingsRepository;

    public TimetableService(TaskRepository tasks, TimetableEntryRepository entries,
                            TimetableSettingsRepository settingsRepository) {
        this.tasks = tasks;
        this.entries = entries;
        this.settingsRepository = settingsRepository;
    }

    @Transactional
    public TimetableDtos.SettingsResponse getSettings() {
        return settingsResponse(getOrCreateSettings());
    }

    @Transactional
    public TimetableDtos.SettingsResponse updateSettings(TimetableDtos.SettingsRequest request) {
        if (!request.workdayStart().isBefore(request.workdayEnd())) {
            throw new IllegalArgumentException("Workday start must be earlier than workday end.");
        }
        long windowMinutes = java.time.Duration.between(request.workdayStart(), request.workdayEnd()).toMinutes();
        if (request.dailyFocusLimitMinutes() > windowMinutes) {
            throw new IllegalArgumentException("Daily focus limit cannot exceed the workday window.");
        }
        TimetableSettings current = getOrCreateSettings();
        current.setWorkdayStart(request.workdayStart());
        current.setWorkdayEnd(request.workdayEnd());
        current.setDailyFocusLimitMinutes(request.dailyFocusLimitMinutes());
        current.setBreakMinutes(request.breakMinutes());
        return settingsResponse(settingsRepository.save(current));
    }

    @Transactional(readOnly = true)
    public TimetableDtos.DayResponse getDay(LocalDate date) {
        List<TimetableEntry> dayEntries = entries.findByScheduleDateOrderByStartTimeAsc(date);
        int focusMinutes = dayEntries.stream().filter(entry -> "TASK".equals(entry.getEntryType()))
                .mapToInt(entry -> (int) java.time.Duration.between(entry.getStartTime(), entry.getEndTime()).toMinutes()).sum();
        List<TimetableDtos.EntryResponse> responseEntries = dayEntries.stream().map(this::entryResponse).toList();
        return new TimetableDtos.DayResponse(date, settingsResponse(settingsRepository.findById(1L).orElseGet(TimetableSettings::new)),
                responseEntries, List.of(), focusMinutes);
    }

    @Transactional
    public TimetableDtos.DayResponse generate(LocalDate date) {
        TimetableSettings settings = getOrCreateSettings();
        entries.deleteByScheduleDateAndGeneratedTrue(date);
        List<Task> openTasks = tasks.findAll().stream()
                .filter(task -> !"COMPLETED".equals(task.getStatus()))
                .filter(task -> task.getDueDate() == null || !task.getDueDate().isAfter(date))
                .sorted(Comparator.comparingInt((Task task) -> priorityRank(task.getPriority()))
                        .thenComparing(task -> task.getDueDate() == null ? LocalDate.MAX : task.getDueDate())
                        .thenComparing(Task::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        List<TimetableDtos.UnscheduledTask> unscheduled = new ArrayList<>();
        LocalTime cursor = settings.getWorkdayStart();
        int focusMinutes = 0;
        boolean hasScheduledTask = false;
        for (Task task : openTasks) {
            Integer duration = task.getEstimatedDurationMinutes();
            if (duration == null) {
                unscheduled.add(new TimetableDtos.UnscheduledTask(task.getId(), task.getTitle(), null, "Add an estimated duration."));
                continue;
            }
            if (focusMinutes + duration > settings.getDailyFocusLimitMinutes()) {
                unscheduled.add(new TimetableDtos.UnscheduledTask(task.getId(), task.getTitle(), duration, "Daily focus limit reached."));
                continue;
            }
            LocalTime taskStart = cursor;
            if (hasScheduledTask && settings.getBreakMinutes() > 0) {
                LocalTime breakEnd = cursor.plusMinutes(settings.getBreakMinutes());
                if (!breakEnd.plusMinutes(duration).isAfter(settings.getWorkdayEnd())) {
                    TimetableEntry pause = new TimetableEntry();
                    pause.setScheduleDate(date);
                    pause.setStartTime(cursor);
                    pause.setEndTime(breakEnd);
                    pause.setEntryType("BREAK");
                    pause.setTitle("Focus break");
                    pause.setGenerated(true);
                    entries.save(pause);
                    taskStart = breakEnd;
                }
            }
            LocalTime taskEnd = taskStart.plusMinutes(duration);
            if (taskEnd.isAfter(settings.getWorkdayEnd())) {
                unscheduled.add(new TimetableDtos.UnscheduledTask(task.getId(), task.getTitle(), duration, "Does not fit in the remaining workday."));
                continue;
            }
            TimetableEntry block = new TimetableEntry();
            block.setScheduleDate(date);
            block.setStartTime(taskStart);
            block.setEndTime(taskEnd);
            block.setEntryType("TASK");
            block.setTitle(task.getTitle());
            block.setTask(task);
            block.setGenerated(true);
            entries.save(block);
            cursor = taskEnd;
            focusMinutes += duration;
            hasScheduledTask = true;
        }
        return dayResponse(date, settings, unscheduled, focusMinutes);
    }

    private TimetableDtos.DayResponse dayResponse(LocalDate date, TimetableSettings settings,
                                                   List<TimetableDtos.UnscheduledTask> unscheduled, int focusMinutes) {
        List<TimetableDtos.EntryResponse> responseEntries = entries.findByScheduleDateOrderByStartTimeAsc(date)
                .stream().map(this::entryResponse).toList();
        return new TimetableDtos.DayResponse(date, settingsResponse(settings), responseEntries, unscheduled, focusMinutes);
    }

    private TimetableDtos.EntryResponse entryResponse(TimetableEntry entry) {
        return new TimetableDtos.EntryResponse(entry.getId(), entry.getTask() == null ? null : entry.getTask().getId(),
                entry.getTask() == null ? entry.getTitle() : entry.getTask().getTitle(), entry.getScheduleDate(),
                entry.getStartTime(), entry.getEndTime(), entry.getEntryType());
    }

    private TimetableSettings getOrCreateSettings() {
        return settingsRepository.findById(1L).orElseGet(() -> settingsRepository.save(new TimetableSettings()));
    }

    private TimetableDtos.SettingsResponse settingsResponse(TimetableSettings settings) {
        return new TimetableDtos.SettingsResponse(settings.getWorkdayStart(), settings.getWorkdayEnd(),
                settings.getDailyFocusLimitMinutes(), settings.getBreakMinutes());
    }

    private int priorityRank(String priority) {
        return switch (priority == null ? "MEDIUM" : priority) {
            case "HIGH" -> 0;
            case "LOW" -> 2;
            default -> 1;
        };
    }
}
