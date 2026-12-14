package com.tasktide.backend.service;

import com.tasktide.backend.habit.Habit;
import com.tasktide.backend.habit.HabitCompletion;
import com.tasktide.backend.repository.HabitCompletionRepository;
import com.tasktide.backend.repository.HabitRepository;
import com.tasktide.backend.repository.TimetableEntryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class HabitService {
    private final HabitRepository habitRepository;
    private final HabitCompletionRepository completionRepository;
    private final CurrentUserService currentUser;
    private final AchievementService achievements;
    private final TimetableEntryRepository timetableEntries;

    public HabitService(HabitRepository habitRepository, HabitCompletionRepository completionRepository, CurrentUserService currentUser,
                        AchievementService achievements, TimetableEntryRepository timetableEntries) {
        this.habitRepository = habitRepository;
        this.completionRepository = completionRepository;
        this.currentUser = currentUser;
        this.achievements = achievements;
        this.timetableEntries = timetableEntries;
    }

    public Habit createHabit(Habit habit) { habit.setOwner(currentUser.getUser()); return habitRepository.save(habit); }
    public List<Habit> getHabits() { return habitRepository.findByOwner_Id(currentUser.getUserId()); }

    public Habit getHabit(Long id) {
        return habitRepository.findByIdAndOwner_Id(id, currentUser.getUserId()).orElseThrow(() -> new HabitNotFoundException(id));
    }

    @Transactional
    public Habit updateHabit(Long id, Habit updates) {
        Habit habit = getHabit(id);
        timetableEntries.deleteByHabit_IdAndOwner_IdAndGeneratedTrue(id, currentUser.getUserId());
        habit.setName(updates.getName());
        habit.setDescription(updates.getDescription());
        habit.setCategory(updates.getCategory());
        habit.setTargetDaysPerWeek(updates.getTargetDaysPerWeek());
        habit.setPreferredTime(updates.getPreferredTime());
        habit.setEstimatedDurationMinutes(updates.getEstimatedDurationMinutes());
        habit.setScheduledDays(updates.getScheduledDays());
        habit.setActive(updates.isActive());
        return habitRepository.save(habit);
    }

    @Transactional
    public void deleteHabit(Long id) {
        Habit habit = getHabit(id);
        timetableEntries.deleteByHabit_IdAndOwner_Id(id, currentUser.getUserId());
        completionRepository.deleteByHabit_Id(id);
        habitRepository.delete(habit);
    }

    public List<HabitCompletion> getCompletions(Long habitId) {
        getHabit(habitId);
        return completionRepository.findByHabit_IdOrderByCompletionDateDesc(habitId);
    }

    @Transactional
    public HabitCompletion createCompletion(Long habitId, HabitCompletion completion) {
        Habit habit = getHabit(habitId);
        if (completionRepository.existsByHabit_IdAndCompletionDate(habitId, completion.getCompletionDate())) {
            throw new DuplicateHabitCompletionException(habitId, completion.getCompletionDate());
        }
        completion.setHabit(habit);
        HabitCompletion saved = completionRepository.save(completion);
        achievements.awardHabitCompletion(habit.getOwner(), saved.getId(), saved.getCompletionDate());
        return saved;
    }

    public void deleteCompletion(Long habitId, Long completionId) {
        HabitCompletion completion = completionRepository.findByIdAndHabit_Id(completionId, habitId)
                .orElseThrow(() -> new HabitCompletionNotFoundException(habitId, completionId));
        completionRepository.delete(completion);
    }
}
