
package com.tasktide.backend.service;

import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.repository.TimetableEntryRepository;
import com.tasktide.backend.task.Task;
import com.tasktide.backend.user.AppUser;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.time.LocalDateTime;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final TimetableEntryRepository timetableEntries;
    private final CurrentUserService currentUser;
    private final AchievementService achievements;

    public TaskService(TaskRepository taskRepository, TimetableEntryRepository timetableEntries, CurrentUserService currentUser,
                       AchievementService achievements) {
        this.taskRepository = taskRepository;
        this.timetableEntries = timetableEntries;
        this.currentUser = currentUser;
        this.achievements = achievements;
    }

    @Transactional
    public Task createTask(Task task) {
        AppUser owner = currentUser.getUser();
        task.setOwner(owner);
        if ("COMPLETED".equals(task.getStatus())) {
            task.setCompletedAt(LocalDateTime.now());
        }
        Task saved = taskRepository.save(task);
        if ("COMPLETED".equals(saved.getStatus())) {
            achievements.awardTaskCompletion(owner, saved.getId(), saved.getCompletedAt().toLocalDate());
        }
        return saved;
    }

    public List<Task> getAllTasks() {
        return taskRepository.findByOwner_Id(currentUser.getUserId());
    }

    public Optional<Task> getTaskById(Long id) {
        return taskRepository.findByIdAndOwner_Id(id, currentUser.getUserId());
    }

    @Transactional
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

        Task saved = taskRepository.save(task);
        if ("COMPLETED".equals(saved.getStatus()) && !"COMPLETED".equals(previousStatus)) {
            achievements.awardTaskCompletion(currentUser.getUser(), saved.getId(), saved.getCompletedAt().toLocalDate());
        }
        return saved;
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
