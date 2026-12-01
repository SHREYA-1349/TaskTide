package com.tasktide.backend.service;

public class TeamNotFoundException extends RuntimeException {
    public TeamNotFoundException(Long id) { super("Team " + id + " was not found."); }
}
