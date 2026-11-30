package com.tasktide.backend.service;

public class HabitNotFoundException extends RuntimeException {
    public HabitNotFoundException(Long id) { super("Habit with id " + id + " was not found"); }
}
