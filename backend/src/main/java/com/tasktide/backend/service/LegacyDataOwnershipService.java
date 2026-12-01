package com.tasktide.backend.service;

import com.tasktide.backend.repository.*;
import com.tasktide.backend.user.AppUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LegacyDataOwnershipService {
    private final TaskRepository tasks;
    private final ProjectRepository projects;
    private final GoalRepository goals;
    private final HabitRepository habits;
    private final TimetableEntryRepository entries;
    private final TimetableSettingsRepository settings;

    public LegacyDataOwnershipService(TaskRepository tasks, ProjectRepository projects, GoalRepository goals,
                                      HabitRepository habits, TimetableEntryRepository entries,
                                      TimetableSettingsRepository settings) {
        this.tasks = tasks;
        this.projects = projects;
        this.goals = goals;
        this.habits = habits;
        this.entries = entries;
        this.settings = settings;
    }

    @Transactional
    public void assignExistingRowsToFirstAccount(AppUser owner) {
        var taskRows = tasks.findAll().stream().filter(row -> row.getOwner() == null).toList();
        taskRows.forEach(row -> row.setOwner(owner));
        tasks.saveAll(taskRows);
        var projectRows = projects.findAll().stream().filter(row -> row.getOwner() == null).toList();
        projectRows.forEach(row -> row.setOwner(owner));
        projects.saveAll(projectRows);
        var goalRows = goals.findAll().stream().filter(row -> row.getOwner() == null).toList();
        goalRows.forEach(row -> row.setOwner(owner));
        goals.saveAll(goalRows);
        var habitRows = habits.findAll().stream().filter(row -> row.getOwner() == null).toList();
        habitRows.forEach(row -> row.setOwner(owner));
        habits.saveAll(habitRows);
        var entryRows = entries.findAll().stream().filter(row -> row.getOwner() == null).toList();
        entryRows.forEach(row -> row.setOwner(owner));
        entries.saveAll(entryRows);
        var settingsRows = settings.findAllByOwnerIsNull();
        settingsRows.forEach(row -> row.setOwner(owner));
        settings.saveAll(settingsRows);
    }
}
