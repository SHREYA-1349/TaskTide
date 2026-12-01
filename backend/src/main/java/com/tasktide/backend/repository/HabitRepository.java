package com.tasktide.backend.repository;

import com.tasktide.backend.habit.Habit;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HabitRepository extends JpaRepository<Habit, Long> {
    java.util.List<Habit> findByOwner_Id(Long ownerId);
    java.util.Optional<Habit> findByIdAndOwner_Id(Long id, Long ownerId);
}
