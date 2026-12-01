package com.tasktide.backend.service;

public class TeamConflictException extends RuntimeException {
    public TeamConflictException(String message) { super(message); }
}
