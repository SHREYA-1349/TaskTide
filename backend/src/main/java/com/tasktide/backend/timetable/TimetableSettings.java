package com.tasktide.backend.timetable;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.tasktide.backend.user.AppUser;
import java.time.LocalTime;

@Entity
@Table(name = "timetable_settings")
public class TimetableSettings {
    @Id
    private Long id;
    @OneToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "owner_id", unique = true)
    @JsonIgnore
    private AppUser owner;
    private LocalTime workdayStart = LocalTime.of(8, 0);
    private LocalTime workdayEnd = LocalTime.of(17, 0);
    private int dailyFocusLimitMinutes = 420;
    private int breakMinutes = 15;

    public TimetableSettings() { }
    public TimetableSettings(AppUser owner) { this.id = owner.getId(); this.owner = owner; }

    public Long getId() { return id; }
    public AppUser getOwner() { return owner; }
    public void setOwner(AppUser value) { owner = value; }
    public LocalTime getWorkdayStart() { return workdayStart; }
    public void setWorkdayStart(LocalTime value) { workdayStart = value; }
    public LocalTime getWorkdayEnd() { return workdayEnd; }
    public void setWorkdayEnd(LocalTime value) { workdayEnd = value; }
    public int getDailyFocusLimitMinutes() { return dailyFocusLimitMinutes; }
    public void setDailyFocusLimitMinutes(int value) { dailyFocusLimitMinutes = value; }
    public int getBreakMinutes() { return breakMinutes; }
    public void setBreakMinutes(int value) { breakMinutes = value; }
}
