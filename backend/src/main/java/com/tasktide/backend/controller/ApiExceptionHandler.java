package com.tasktide.backend.controller;

import com.tasktide.backend.service.TaskNotFoundException;
import com.tasktide.backend.service.ProjectNotFoundException;
import com.tasktide.backend.service.ProjectTaskNotFoundException;
import com.tasktide.backend.service.GoalNotFoundException;
import com.tasktide.backend.service.KeyResultNotFoundException;
import com.tasktide.backend.service.HabitNotFoundException;
import com.tasktide.backend.service.HabitCompletionNotFoundException;
import com.tasktide.backend.service.DuplicateHabitCompletionException;
import com.tasktide.backend.service.TeamConflictException;
import com.tasktide.backend.service.TeamNotFoundException;
import com.tasktide.backend.service.TeamPermissionException;
import com.tasktide.backend.service.TeamWorkItemNotFoundException;
import com.tasktide.backend.service.TeamWorkItemPermissionException;
import com.tasktide.backend.service.NotificationNotFoundException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.security.core.AuthenticationException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(TaskNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handleTaskNotFound(TaskNotFoundException exception) {
        return errorResponse(HttpStatus.NOT_FOUND, exception.getMessage());
    }

    @ExceptionHandler({ProjectNotFoundException.class, ProjectTaskNotFoundException.class})
    public ResponseEntity<Map<String, Object>> handleProjectNotFound(RuntimeException exception) {
        return errorResponse(HttpStatus.NOT_FOUND, exception.getMessage());
    }

    @ExceptionHandler({GoalNotFoundException.class, KeyResultNotFoundException.class, HabitNotFoundException.class, HabitCompletionNotFoundException.class})
    public ResponseEntity<Map<String, Object>> handleGoalOrHabitNotFound(RuntimeException exception) {
        return errorResponse(HttpStatus.NOT_FOUND, exception.getMessage());
    }

    @ExceptionHandler(DuplicateHabitCompletionException.class)
    public ResponseEntity<Map<String, Object>> handleDuplicateHabitCompletion(DuplicateHabitCompletionException exception) {
        return errorResponse(HttpStatus.CONFLICT, exception.getMessage());
    }

    @ExceptionHandler({TeamNotFoundException.class, TeamWorkItemNotFoundException.class})
    public ResponseEntity<Map<String, Object>> handleTeamNotFound(RuntimeException exception) {
        return errorResponse(HttpStatus.NOT_FOUND, exception.getMessage());
    }

    @ExceptionHandler(NotificationNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNotificationNotFound(NotificationNotFoundException exception) {
        return errorResponse(HttpStatus.NOT_FOUND, exception.getMessage());
    }

    @ExceptionHandler(TeamConflictException.class)
    public ResponseEntity<Map<String, Object>> handleTeamConflict(TeamConflictException exception) {
        return errorResponse(HttpStatus.CONFLICT, exception.getMessage());
    }

    @ExceptionHandler(TeamPermissionException.class)
    public ResponseEntity<Map<String, Object>> handleTeamPermission(TeamPermissionException exception) {
        return errorResponse(HttpStatus.FORBIDDEN, exception.getMessage());
    }

    @ExceptionHandler(TeamWorkItemPermissionException.class)
    public ResponseEntity<Map<String, Object>> handleTeamWorkItemPermission(TeamWorkItemPermissionException exception) {
        return errorResponse(HttpStatus.FORBIDDEN, exception.getMessage());
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<Map<String, Object>> handleAuthenticationFailure(AuthenticationException exception) {
        return errorResponse(HttpStatus.UNAUTHORIZED, "Email or password is incorrect.");
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleInvalidRequest(IllegalArgumentException exception) {
        return errorResponse(HttpStatus.BAD_REQUEST, exception.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException exception) {
        Map<String, String> details = new LinkedHashMap<>();
        exception.getBindingResult().getFieldErrors().forEach(error ->
                details.putIfAbsent(error.getField(), error.getDefaultMessage()));

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", HttpStatus.BAD_REQUEST.value());
        body.put("error", "Validation failed");
        body.put("details", details);
        return ResponseEntity.badRequest().body(body);
    }

    private ResponseEntity<Map<String, Object>> errorResponse(HttpStatus status, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", status.value());
        body.put("error", status.getReasonPhrase());
        body.put("message", message);
        return ResponseEntity.status(status).body(body);
    }
}
