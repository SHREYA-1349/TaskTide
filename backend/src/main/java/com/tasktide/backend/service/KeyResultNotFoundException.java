package com.tasktide.backend.service;

public class KeyResultNotFoundException extends RuntimeException {
    public KeyResultNotFoundException(Long goalId, Long keyResultId) {
        super("Key result with id " + keyResultId + " was not found for goal " + goalId);
    }
}
