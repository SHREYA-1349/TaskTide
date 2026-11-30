package com.tasktide.backend.service;

public class ProjectTaskNotFoundException extends RuntimeException {
    public ProjectTaskNotFoundException(Long projectId, Long taskId) {
        super("Task with id " + taskId + " is not linked to project " + projectId);
    }
}
