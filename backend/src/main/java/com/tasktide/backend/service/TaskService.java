
package com.tasktide.backend.service;

import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.repository.GoalRepository;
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
    private final GoalRepository goalRepository;

    public TaskService(TaskRepository taskRepository, TimetableEntryRepository timetableEntries, CurrentUserService currentUser,
                       AchievementService achievements, GoalRepository goalRepository) {
        this.taskRepository = taskRepository;
        this.timetableEntries = timetableEntries;
        this.currentUser = currentUser;
        this.achievements = achievements;
        this.goalRepository = goalRepository;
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
    public Task linkGoal(Long taskId, Long goalId) {
        Long ownerId = currentUser.getUserId();
        Task task = taskRepository.findByIdAndOwner_Id(taskId, ownerId)
                .orElseThrow(() -> new TaskNotFoundException(taskId));
        var goal = goalRepository.findByIdAndOwner_Id(goalId, ownerId)
                .orElseThrow(() -> new GoalNotFoundException(goalId));
        task.setGoal(goal);
        return taskRepository.save(task);
    }

    @Transactional
    public Task unlinkGoal(Long taskId) {
        Task task = taskRepository.findByIdAndOwner_Id(taskId, currentUser.getUserId())
                .orElseThrow(() -> new TaskNotFoundException(taskId));
        task.setGoal(null);
        return taskRepository.save(task);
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

    @Transactional
    public void deleteTask(Long id) {
        Long ownerId = currentUser.getUserId();
        if (!taskRepository.existsByIdAndOwner_Id(id, ownerId)) {
            throw new TaskNotFoundException(id);
        }
        timetableEntries.deleteByTask_IdAndOwner_Id(id, ownerId);
        taskRepository.delete(taskRepository.findByIdAndOwner_Id(id, ownerId).orElseThrow(() -> new TaskNotFoundException(id)));
    }
}
