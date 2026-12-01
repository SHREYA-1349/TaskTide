package com.tasktide.backend.service;

public class TeamPermissionException extends RuntimeException {
    public TeamPermissionException() { super("Only the team owner can make this change."); }
}
