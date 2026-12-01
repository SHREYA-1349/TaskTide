package com.tasktide.backend.repository;

import com.tasktide.backend.timetable.TimetableSettings;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TimetableSettingsRepository extends JpaRepository<TimetableSettings, Long> { }
