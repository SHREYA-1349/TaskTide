package com.tasktide.backend.repository;

import com.tasktide.backend.timetable.TimetableEntry;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TimetableEntryRepository extends JpaRepository<TimetableEntry, Long> {
    List<TimetableEntry> findByScheduleDateOrderByStartTimeAsc(LocalDate scheduleDate);
    void deleteByScheduleDateAndGeneratedTrue(LocalDate scheduleDate);
}
