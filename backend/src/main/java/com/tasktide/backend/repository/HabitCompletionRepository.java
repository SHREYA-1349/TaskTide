package com.tasktide.backend.repository;

import com.tasktide.backend.habit.HabitCompletion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface HabitCompletionRepository extends JpaRepository<HabitCompletion, Long> {
    List<HabitCompletion> findByHabit_IdOrderByCompletionDateDesc(Long habitId);
    List<HabitCompletion> findByHabit_Owner_IdAndCompletionDateBetween(Long ownerId, LocalDate from, LocalDate to);
    Optional<HabitCompletion> findByIdAndHabit_Id(Long id, Long habitId);
    boolean existsByHabit_IdAndCompletionDate(Long habitId, LocalDate completionDate);
    void deleteByHabit_Id(Long habitId);
}
