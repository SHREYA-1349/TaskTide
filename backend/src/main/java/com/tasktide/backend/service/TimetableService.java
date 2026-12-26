package com.tasktide.backend.service;

import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.repository.HabitRepository;
import com.tasktide.backend.repository.TimetableEntryRepository;
import com.tasktide.backend.repository.TimetableSettingsRepository;
import com.tasktide.backend.task.Task;
import com.tasktide.backend.habit.Habit;
import com.tasktide.backend.timetable.TimetableDtos;
import com.tasktide.backend.timetable.TimetableEntry;
import com.tasktide.backend.timetable.TimetableSettings;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.DayOfWeek;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TimetableService {
    private final TaskRepository tasks;
    private final TimetableEntryRepository entries;
    private final TimetableSettingsRepository settingsRepository;
    private final CurrentUserService currentUser;
    private final HabitRepository habits;

    public TimetableService(TaskRepository tasks, TimetableEntryRepository entries,
                            TimetableSettingsRepository settingsRepository, CurrentUserService currentUser,
                            HabitRepository habits) {
        this.tasks = tasks;
        this.entries = entries;
        this.settingsRepository = settingsRepository;
        this.currentUser = currentUser;
        this.habits = habits;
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
        Long ownerId = currentUser.getUserId();
        List<TimetableEntry> dayEntries = entries.findByOwner_IdAndScheduleDateOrderByStartTimeAsc(ownerId, date);
        int focusMinutes = dayEntries.stream().filter(entry -> "TASK".equals(entry.getEntryType()))
                .mapToInt(entry -> (int) java.time.Duration.between(entry.getStartTime(), entry.getEndTime()).toMinutes()).sum();
        List<TimetableDtos.EntryResponse> responseEntries = dayEntries.stream().map(this::entryResponse).toList();
        return new TimetableDtos.DayResponse(date, settingsResponse(settingsRepository.findByOwner_Id(ownerId).orElseGet(() -> new TimetableSettings(currentUser.getUser()))),
                responseEntries, List.of(), List.of(), focusMinutes);
    }

    @Transactional
    public TimetableDtos.DayResponse generate(LocalDate date) {
        TimetableSettings settings = getOrCreateSettings();
        Long ownerId = currentUser.getUserId();
        entries.deleteByOwner_IdAndScheduleDateAndGeneratedTrue(ownerId, date);
        List<TimetableEntry> commitments = entries.findByOwner_IdAndScheduleDateOrderByStartTimeAsc(ownerId, date).stream()
                .filter(entry -> !entry.isGenerated() && ("FIXED".equals(entry.getEntryType()) || "TASK".equals(entry.getEntryType()))).toList();
        List<TimetableDtos.UnscheduledHabit> unscheduledHabits = new ArrayList<>();
        List<TimetableEntry> schedulingBlocks = new ArrayList<>(commitments);
        List<Habit> todaysHabits = habits.findByOwner_Id(ownerId).stream()
                .filter(Habit::isActive)
                .filter(habit -> habit.getScheduledDays() != null && habit.getScheduledDays().contains(date.getDayOfWeek()))
                .sorted(Comparator.comparing(Habit::getPreferredTime, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Habit::getName, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();
        for (Habit habit : todaysHabits) {
            if (habit.getPreferredTime() == null || habit.getEstimatedDurationMinutes() == null) {
                unscheduledHabits.add(new TimetableDtos.UnscheduledHabit(habit.getId(), habit.getName(),
                        "Add a preferred time and duration to schedule this habit."));
                continue;
            }
            LocalTime habitStart = habit.getPreferredTime();
            if (habitStart.isBefore(settings.getWorkdayStart()) || !habitStart.isBefore(settings.getWorkdayEnd())
                    || Duration.between(habitStart, settings.getWorkdayEnd()).toMinutes() < habit.getEstimatedDurationMinutes()) {
                unscheduledHabits.add(new TimetableDtos.UnscheduledHabit(habit.getId(), habit.getName(),
                        "This habit does not fit inside your saved workday."));
                continue;
            }
            LocalTime habitEnd = habitStart.plusMinutes(habit.getEstimatedDurationMinutes());
            boolean overlaps = schedulingBlocks.stream().anyMatch(block -> habitStart.isBefore(block.getEndTime())
                    && habitEnd.isAfter(block.getStartTime()));
            if (overlaps) {
                unscheduledHabits.add(new TimetableDtos.UnscheduledHabit(habit.getId(), habit.getName(),
                        "This habit overlaps another scheduled block."));
                continue;
            }
            TimetableEntry habitBlock = new TimetableEntry();
            habitBlock.setScheduleDate(date);
            habitBlock.setStartTime(habitStart);
            habitBlock.setEndTime(habitEnd);
            habitBlock.setEntryType("HABIT");
            habitBlock.setTitle(habit.getName());
            habitBlock.setHabit(habit);
            habitBlock.setGenerated(true);
            habitBlock.setOwner(currentUser.getUser());
            schedulingBlocks.add(entries.save(habitBlock));
        }
        schedulingBlocks.sort(Comparator.comparing(TimetableEntry::getStartTime));
        List<Task> openTasks = tasks.findByOwner_Id(ownerId).stream()
                .filter(task -> !"COMPLETED".equals(task.getStatus()))
                .filter(task -> task.getDueDate() == null || !task.getDueDate().isAfter(date))
                .sorted(Comparator.comparingInt((Task task) -> priorityRank(task.getPriority()))
                        .thenComparing(task -> task.getDueDate() == null ? LocalDate.MAX : task.getDueDate())
                        .thenComparing(Task::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        List<TimetableDtos.UnscheduledTask> unscheduled = new ArrayList<>();
        List<Task> estimableTasks = new ArrayList<>();
        for (Task task : openTasks) {
            if (task.getEstimatedDurationMinutes() == null) {
                unscheduled.add(new TimetableDtos.UnscheduledTask(task.getId(), task.getTitle(), null, "Add an estimated duration."));
            } else {
                estimableTasks.add(task);
            }
        }
        Set<Long> scheduledIds = new HashSet<>();
        int focusMinutes = 0;
        for (TimetableEntry pinned : commitments) {
            if ("TASK".equals(pinned.getEntryType()) && pinned.getTask() != null) {
                scheduledIds.add(pinned.getTask().getId());
                focusMinutes += (int) java.time.Duration.between(pinned.getStartTime(), pinned.getEndTime()).toMinutes();
            }
        }
        LocalTime segmentStart = settings.getWorkdayStart();
        for (TimetableEntry commitment : schedulingBlocks) {
            focusMinutes = scheduleSegment(date, segmentStart, commitment.getStartTime(), estimableTasks,
                    scheduledIds, unscheduled, settings, focusMinutes);
            segmentStart = commitment.getEndTime();
        }
        focusMinutes = scheduleSegment(date, segmentStart, settings.getWorkdayEnd(), estimableTasks,
                scheduledIds, unscheduled, settings, focusMinutes);
        for (Task task : estimableTasks) {
            if (scheduledIds.contains(task.getId()) || unscheduled.stream().anyMatch(item -> item.taskId().equals(task.getId()))) continue;
            String reason = focusMinutes + task.getEstimatedDurationMinutes() > settings.getDailyFocusLimitMinutes()
                    ? "Daily focus limit reached." : "Does not fit around fixed commitments in the remaining workday.";
            unscheduled.add(new TimetableDtos.UnscheduledTask(task.getId(), task.getTitle(), task.getEstimatedDurationMinutes(), reason));
        }
        return dayResponse(date, settings, unscheduled, unscheduledHabits, focusMinutes);
    }

    @Transactional
    public TimetableDtos.EntryResponse addCommitment(TimetableDtos.CommitmentRequest request) {
        if (!request.startTime().isBefore(request.endTime())) {
            throw new IllegalArgumentException("Commitment start must be earlier than its end.");
        }
        TimetableSettings settings = getOrCreateSettings();
        if (request.startTime().isBefore(settings.getWorkdayStart()) || request.endTime().isAfter(settings.getWorkdayEnd())) {
            throw new IllegalArgumentException("Commitment must fit inside your saved workday.");
        }
        Long ownerId = currentUser.getUserId();
        List<TimetableEntry> dayEntries = entries.findByOwner_IdAndScheduleDateOrderByStartTimeAsc(ownerId, request.scheduleDate());
        boolean conflict = dayEntries.stream().filter(entry -> !entry.isGenerated()
                        && ("FIXED".equals(entry.getEntryType()) || "TASK".equals(entry.getEntryType())))
                .anyMatch(entry -> request.startTime().isBefore(entry.getEndTime()) && request.endTime().isAfter(entry.getStartTime()));
        if (conflict) throw new IllegalArgumentException("This commitment overlaps another fixed commitment.");

        // A new fixed block invalidates the current generated plan; regeneration will place tasks around it.
        entries.deleteByOwner_IdAndScheduleDateAndGeneratedTrue(ownerId, request.scheduleDate());
        TimetableEntry entry = new TimetableEntry();
        entry.setScheduleDate(request.scheduleDate());
        entry.setStartTime(request.startTime());
        entry.setEndTime(request.endTime());
        entry.setEntryType("FIXED");
        entry.setTitle(request.title().trim());
        entry.setGenerated(false);
        entry.setOwner(currentUser.getUser());
        return entryResponse(entries.save(entry));
    }

    @Transactional
    public void deleteCommitment(Long id) {
        TimetableEntry entry = entries.findById(id).filter(row -> row.getOwner() != null && currentUser.getUserId().equals(row.getOwner().getId()))
                .orElseThrow(() -> new IllegalArgumentException("Timetable commitment " + id + " was not found."));
        if (!"FIXED".equals(entry.getEntryType()) || entry.isGenerated()) {
            throw new IllegalArgumentException("Only fixed commitments can be deleted with this endpoint.");
        }
        entries.delete(entry);
    }

    @Transactional
    public TimetableDtos.EntryResponse rescheduleTask(Long id, TimetableDtos.TimeChangeRequest request) {
        TimetableEntry entry = entries.findById(id).filter(row -> row.getOwner() != null && currentUser.getUserId().equals(row.getOwner().getId()))
                .orElseThrow(() -> new IllegalArgumentException("Timetable entry " + id + " was not found."));
        if (!"TASK".equals(entry.getEntryType()) || entry.getTask() == null) {
            throw new IllegalArgumentException("Only scheduled task blocks can be moved.");
        }
        if (!request.startTime().isBefore(request.endTime())) {
            throw new IllegalArgumentException("New start time must be earlier than the end time.");
        }
        long movedMinutes = java.time.Duration.between(request.startTime(), request.endTime()).toMinutes();
        if (movedMinutes != entry.getTask().getEstimatedDurationMinutes()) {
            throw new IllegalArgumentException("Keep the task block length equal to its saved duration estimate.");
        }
        TimetableSettings settings = getOrCreateSettings();
        if (request.startTime().isBefore(settings.getWorkdayStart()) || request.endTime().isAfter(settings.getWorkdayEnd())) {
            throw new IllegalArgumentException("Task must fit inside your saved workday.");
        }
        boolean conflict = entries.findByOwner_IdAndScheduleDateOrderByStartTimeAsc(currentUser.getUserId(), entry.getScheduleDate()).stream()
                .filter(other -> !other.getId().equals(id))
                .anyMatch(other -> request.startTime().isBefore(other.getEndTime()) && request.endTime().isAfter(other.getStartTime()));
        if (conflict) throw new IllegalArgumentException("That time overlaps another timetable block.");
        entry.setStartTime(request.startTime());
        entry.setEndTime(request.endTime());
        entry.setGenerated(false);
        return entryResponse(entries.save(entry));
    }

    private int scheduleSegment(LocalDate date, LocalTime start, LocalTime end, List<Task> candidates,
                                Set<Long> scheduledIds, List<TimetableDtos.UnscheduledTask> unscheduled,
                                TimetableSettings settings, int focusMinutes) {
        LocalTime cursor = start;
        boolean scheduledInSegment = false;
        if (!start.isBefore(end)) return focusMinutes;
        for (Task task : candidates) {
            if (scheduledIds.contains(task.getId())
                    || unscheduled.stream().anyMatch(item -> item.taskId().equals(task.getId()))) continue;
            int duration = task.getEstimatedDurationMinutes();
            if (focusMinutes + duration > settings.getDailyFocusLimitMinutes()) {
                unscheduled.add(new TimetableDtos.UnscheduledTask(task.getId(), task.getTitle(), duration, "Daily focus limit reached."));
                continue;
            }
            long remainingMinutes = Duration.between(cursor, end).toMinutes();
            if (duration > remainingMinutes) continue;
            LocalTime taskStart = cursor;
            if (scheduledInSegment && settings.getBreakMinutes() > 0
                    && (long) settings.getBreakMinutes() + duration <= remainingMinutes) {
                taskStart = cursor.plusMinutes(settings.getBreakMinutes());
            }
            LocalTime taskEnd = taskStart.plusMinutes(duration);
            if (taskEnd.isAfter(end)) continue;
            if (taskStart.isAfter(cursor)) {
                TimetableEntry pause = new TimetableEntry();
                pause.setScheduleDate(date);
                pause.setStartTime(cursor);
                pause.setEndTime(taskStart);
                pause.setEntryType("BREAK");
                pause.setTitle("Focus break");
                pause.setGenerated(true);
                pause.setOwner(currentUser.getUser());
                entries.save(pause);
            }
            TimetableEntry block = new TimetableEntry();
            block.setScheduleDate(date);
            block.setStartTime(taskStart);
            block.setEndTime(taskEnd);
            block.setEntryType("TASK");
            block.setTitle(task.getTitle());
            block.setTask(task);
            block.setGenerated(true);
            block.setOwner(currentUser.getUser());
            entries.save(block);
            cursor = taskEnd;
            focusMinutes += duration;
            scheduledIds.add(task.getId());
            scheduledInSegment = true;
        }
        return focusMinutes;
    }

    private TimetableDtos.DayResponse dayResponse(LocalDate date, TimetableSettings settings,
                                                   List<TimetableDtos.UnscheduledTask> unscheduled,
                                                   List<TimetableDtos.UnscheduledHabit> unscheduledHabits, int focusMinutes) {
        List<TimetableDtos.EntryResponse> responseEntries = entries.findByOwner_IdAndScheduleDateOrderByStartTimeAsc(currentUser.getUserId(), date)
                .stream().map(this::entryResponse).toList();
        return new TimetableDtos.DayResponse(date, settingsResponse(settings), responseEntries, unscheduled, unscheduledHabits, focusMinutes);
    }

    private TimetableDtos.EntryResponse entryResponse(TimetableEntry entry) {
        return new TimetableDtos.EntryResponse(entry.getId(), entry.getTask() == null ? null : entry.getTask().getId(),
                entry.getTask() == null ? null : entry.getTask().getGoalId(),
                entry.getHabit() == null ? null : entry.getHabit().getId(),
                entry.getTask() == null || entry.getTask().getGoal() == null ? null : entry.getTask().getGoal().getTitle(),
                entry.getTask() == null ? entry.getTitle() : entry.getTask().getTitle(), entry.getScheduleDate(),
                entry.getStartTime(), entry.getEndTime(), entry.getEntryType(), !entry.isGenerated());
    }

    private TimetableSettings getOrCreateSettings() {
        Long ownerId = currentUser.getUserId();
        return settingsRepository.findByOwner_Id(ownerId)
                .orElseGet(() -> settingsRepository.save(new TimetableSettings(currentUser.getUser())));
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
