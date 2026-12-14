package com.tasktide.backend.repository;

import com.tasktide.backend.timetable.TimetableEntry;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TimetableEntryRepository extends JpaRepository<TimetableEntry, Long> {
    List<TimetableEntry> findByOwner_IdAndScheduleDateOrderByStartTimeAsc(Long ownerId, LocalDate scheduleDate);
    void deleteByOwner_IdAndScheduleDateAndGeneratedTrue(Long ownerId, LocalDate scheduleDate);
    List<TimetableEntry> findByOwner_Id(Long ownerId);
    void deleteByTask_IdAndOwner_Id(Long taskId, Long ownerId);
    void deleteByHabit_IdAndOwner_IdAndGeneratedTrue(Long habitId, Long ownerId);
    void deleteByHabit_IdAndOwner_Id(Long habitId, Long ownerId);
}
