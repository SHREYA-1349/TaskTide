package com.tasktide.backend.service;

public class NotificationNotFoundException extends RuntimeException {
    public NotificationNotFoundException(Long id) { super("Notification " + id + " was not found."); }
}
