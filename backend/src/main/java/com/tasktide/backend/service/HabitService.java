package com.tasktide.backend.service;

import com.tasktide.backend.habit.Habit;
import com.tasktide.backend.habit.HabitCompletion;
import com.tasktide.backend.repository.HabitCompletionRepository;
import com.tasktide.backend.repository.HabitRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class HabitService {
    private final HabitRepository habitRepository;
    private final HabitCompletionRepository completionRepository;

    public HabitService(HabitRepository habitRepository, HabitCompletionRepository completionRepository) {
        this.habitRepository = habitRepository;
        this.completionRepository = completionRepository;
    }

    public Habit createHabit(Habit habit) { return habitRepository.save(habit); }
    public List<Habit> getHabits() { return habitRepository.findAll(); }

    public Habit getHabit(Long id) {
        return habitRepository.findById(id).orElseThrow(() -> new HabitNotFoundException(id));
    }

    public Habit updateHabit(Long id, Habit updates) {
        Habit habit = getHabit(id);
        habit.setName(updates.getName());
        habit.setDescription(updates.getDescription());
        habit.setCategory(updates.getCategory());
        habit.setTargetDaysPerWeek(updates.getTargetDaysPerWeek());
        habit.setPreferredTime(updates.getPreferredTime());
        habit.setActive(updates.isActive());
        return habitRepository.save(habit);
    }

    @Transactional
    public void deleteHabit(Long id) {
        Habit habit = getHabit(id);
        completionRepository.deleteByHabit_Id(id);
        habitRepository.delete(habit);
    }

    public List<HabitCompletion> getCompletions(Long habitId) {
        getHabit(habitId);
        return completionRepository.findByHabit_IdOrderByCompletionDateDesc(habitId);
    }

    public HabitCompletion createCompletion(Long habitId, HabitCompletion completion) {
        Habit habit = getHabit(habitId);
        if (completionRepository.existsByHabit_IdAndCompletionDate(habitId, completion.getCompletionDate())) {
            throw new DuplicateHabitCompletionException(habitId, completion.getCompletionDate());
        }
        completion.setHabit(habit);
        return completionRepository.save(completion);
    }

    public void deleteCompletion(Long habitId, Long completionId) {
        HabitCompletion completion = completionRepository.findByIdAndHabit_Id(completionId, habitId)
                .orElseThrow(() -> new HabitCompletionNotFoundException(habitId, completionId));
        completionRepository.delete(completion);
    }
}
