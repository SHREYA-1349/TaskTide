package com.tasktide.backend.service;

public class TeamWorkItemNotFoundException extends RuntimeException {
    public TeamWorkItemNotFoundException(Long id) { super("Team work item " + id + " was not found."); }
}
