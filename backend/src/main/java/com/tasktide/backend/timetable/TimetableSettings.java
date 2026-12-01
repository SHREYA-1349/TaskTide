package com.tasktide.backend.timetable;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalTime;

@Entity
@Table(name = "timetable_settings")
public class TimetableSettings {
    @Id
    private Long id = 1L;
    private LocalTime workdayStart = LocalTime.of(8, 0);
    private LocalTime workdayEnd = LocalTime.of(17, 0);
    private int dailyFocusLimitMinutes = 420;
    private int breakMinutes = 15;

    public Long getId() { return id; }
    public LocalTime getWorkdayStart() { return workdayStart; }
    public void setWorkdayStart(LocalTime value) { workdayStart = value; }
    public LocalTime getWorkdayEnd() { return workdayEnd; }
    public void setWorkdayEnd(LocalTime value) { workdayEnd = value; }
    public int getDailyFocusLimitMinutes() { return dailyFocusLimitMinutes; }
    public void setDailyFocusLimitMinutes(int value) { dailyFocusLimitMinutes = value; }
    public int getBreakMinutes() { return breakMinutes; }
    public void setBreakMinutes(int value) { breakMinutes = value; }
}
