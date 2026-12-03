package com.tasktide.backend.service;

public class TeamWorkItemPermissionException extends RuntimeException {
    public TeamWorkItemPermissionException() { super("You cannot make this change to the team work item."); }
}
