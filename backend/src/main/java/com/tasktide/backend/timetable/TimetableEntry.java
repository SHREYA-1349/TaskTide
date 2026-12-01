package com.tasktide.backend.timetable;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.tasktide.backend.task.Task;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "timetable_entries")
public class TimetableEntry {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private LocalDate scheduleDate;
    @Column(nullable = false)
    private LocalTime startTime;
    @Column(nullable = false)
    private LocalTime endTime;
    @Column(nullable = false, length = 20)
    private String entryType;
    @Column(length = 150)
    private String title;
    @Column(nullable = false)
    private boolean generated;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id", foreignKey = @ForeignKey(name = "fk_timetable_entry_task"))
    @JsonIgnore
    private Task task;

    public Long getId() { return id; }
    public LocalDate getScheduleDate() { return scheduleDate; }
    public void setScheduleDate(LocalDate value) { scheduleDate = value; }
    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime value) { startTime = value; }
    public LocalTime getEndTime() { return endTime; }
    public void setEndTime(LocalTime value) { endTime = value; }
    public String getEntryType() { return entryType; }
    public void setEntryType(String value) { entryType = value; }
    public String getTitle() { return title; }
    public void setTitle(String value) { title = value; }
    public boolean isGenerated() { return generated; }
    public void setGenerated(boolean value) { generated = value; }
    public Task getTask() { return task; }
    public void setTask(Task value) { task = value; }
}
