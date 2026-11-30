package com.tasktide.backend.service;

public class HabitCompletionNotFoundException extends RuntimeException {
    public HabitCompletionNotFoundException(Long habitId, Long completionId) {
        super("Completion with id " + completionId + " was not found for habit " + habitId);
    }
}
