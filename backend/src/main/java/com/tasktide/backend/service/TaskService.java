
package com.tasktide.backend.service;

import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.repository.TimetableEntryRepository;
import com.tasktide.backend.task.Task;
import com.tasktide.backend.user.AppUser;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.time.LocalDateTime;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final TimetableEntryRepository timetableEntries;
    private final CurrentUserService currentUser;

    public TaskService(TaskRepository taskRepository, TimetableEntryRepository timetableEntries, CurrentUserService currentUser) {
        this.taskRepository = taskRepository;
        this.timetableEntries = timetableEntries;
        this.currentUser = currentUser;
    }

    public Task createTask(Task task) {
        task.setOwner(currentUser.getUser());
        if ("COMPLETED".equals(task.getStatus())) {
            task.setCompletedAt(LocalDateTime.now());
        }
        return taskRepository.save(task);
    }

    public List<Task> getAllTasks() {
        return taskRepository.findByOwner_Id(currentUser.getUserId());
    }

    public Optional<Task> getTaskById(Long id) {
        return taskRepository.findByIdAndOwner_Id(id, currentUser.getUserId());
    }

    public Task updateTask(Long id, Task updatedTask) {
        Task task = taskRepository.findByIdAndOwner_Id(id, currentUser.getUserId())
                .orElseThrow(() -> new TaskNotFoundException(id));

        String previousStatus = task.getStatus();
        task.setTitle(updatedTask.getTitle());
        task.setDescription(updatedTask.getDescription());
        task.setDueDate(updatedTask.getDueDate());
        if (updatedTask.isEstimatedDurationProvided()) {
            task.setEstimatedDurationMinutes(updatedTask.getEstimatedDurationMinutes());
        }
        task.setPriority(updatedTask.getPriority());
        task.setStatus(updatedTask.getStatus());
        if ("COMPLETED".equals(updatedTask.getStatus()) && !"COMPLETED".equals(previousStatus)) {
            task.setCompletedAt(LocalDateTime.now());
        } else if (!"COMPLETED".equals(updatedTask.getStatus())) {
            task.setCompletedAt(null);
        }

        return taskRepository.save(task);
    }

    public void deleteTask(Long id) {
        Long ownerId = currentUser.getUserId();
        if (!taskRepository.existsByIdAndOwner_Id(id, ownerId)) {
            throw new TaskNotFoundException(id);
        }
        timetableEntries.deleteByTask_IdAndOwner_Id(id, ownerId);
        taskRepository.delete(taskRepository.findByIdAndOwner_Id(id, ownerId).orElseThrow(() -> new TaskNotFoundException(id)));
    }
}
