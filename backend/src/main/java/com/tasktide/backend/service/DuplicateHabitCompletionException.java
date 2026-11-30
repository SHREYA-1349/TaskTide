package com.tasktide.backend.service;

import java.time.LocalDate;

public class DuplicateHabitCompletionException extends RuntimeException {
    public DuplicateHabitCompletionException(Long habitId, LocalDate date) {
        super("Habit " + habitId + " is already recorded as complete on " + date);
    }
}
