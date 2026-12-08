package com.tasktide.backend.service;

import com.tasktide.backend.goal.Goal;
import com.tasktide.backend.goal.KeyResult;
import com.tasktide.backend.repository.GoalRepository;
import com.tasktide.backend.repository.KeyResultRepository;
import com.tasktide.backend.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class GoalService {
    private final GoalRepository goalRepository;
    private final KeyResultRepository keyResultRepository;
    private final CurrentUserService currentUser;
    private final AchievementService achievements;
    private final TaskRepository taskRepository;

    public GoalService(GoalRepository goalRepository, KeyResultRepository keyResultRepository, CurrentUserService currentUser,
                       AchievementService achievements, TaskRepository taskRepository) {
        this.goalRepository = goalRepository;
        this.keyResultRepository = keyResultRepository;
        this.currentUser = currentUser;
        this.achievements = achievements;
        this.taskRepository = taskRepository;
    }

    @Transactional
    public Goal createGoal(Goal goal) {
        goal.setOwner(currentUser.getUser());
        Goal saved = goalRepository.save(goal);
        if ("COMPLETED".equals(saved.getStatus())) achievements.awardGoalCompletion(currentUser.getUser(), saved.getId(), java.time.LocalDate.now());
        return saved;
    }
    public List<Goal> getGoals() { return goalRepository.findByOwner_Id(currentUser.getUserId()); }

    public Goal getGoal(Long id) {
        return goalRepository.findByIdAndOwner_Id(id, currentUser.getUserId()).orElseThrow(() -> new GoalNotFoundException(id));
    }

    @Transactional
    public Goal updateGoal(Long id, Goal updates) {
        Goal goal = getGoal(id);
        String previousStatus = goal.getStatus();
        goal.setTitle(updates.getTitle());
        goal.setDescription(updates.getDescription());
        goal.setCategory(updates.getCategory());
        goal.setStatus(updates.getStatus());
        goal.setTargetDate(updates.getTargetDate());
        Goal saved = goalRepository.save(goal);
        if ("COMPLETED".equals(saved.getStatus()) && !"COMPLETED".equals(previousStatus)) {
            achievements.awardGoalCompletion(currentUser.getUser(), saved.getId(), java.time.LocalDate.now());
        }
        return saved;
    }

    @Transactional
    public void deleteGoal(Long id) {
        Goal goal = getGoal(id);
        List<com.tasktide.backend.task.Task> linkedTasks = taskRepository.findByGoal_IdAndOwner_Id(id, currentUser.getUserId());
        linkedTasks.forEach(task -> task.setGoal(null));
        taskRepository.saveAll(linkedTasks);
        keyResultRepository.deleteByGoal_Id(id);
        goalRepository.delete(goal);
    }

    public List<KeyResult> getKeyResults(Long goalId) {
        getGoal(goalId);
        return keyResultRepository.findByGoal_IdOrderByIdAsc(goalId);
    }

    public KeyResult createKeyResult(Long goalId, KeyResult keyResult) {
        keyResult.setGoal(getGoal(goalId));
        return keyResultRepository.save(keyResult);
    }

    public KeyResult updateKeyResult(Long goalId, Long keyResultId, KeyResult updates) {
        KeyResult keyResult = keyResultRepository.findByIdAndGoal_Id(keyResultId, goalId)
                .orElseThrow(() -> new KeyResultNotFoundException(goalId, keyResultId));
        keyResult.setTitle(updates.getTitle());
        keyResult.setCurrentValue(updates.getCurrentValue());
        keyResult.setTargetValue(updates.getTargetValue());
        keyResult.setUnit(updates.getUnit());
        return keyResultRepository.save(keyResult);
    }

    public void deleteKeyResult(Long goalId, Long keyResultId) {
        KeyResult keyResult = keyResultRepository.findByIdAndGoal_Id(keyResultId, goalId)
                .orElseThrow(() -> new KeyResultNotFoundException(goalId, keyResultId));
        keyResultRepository.delete(keyResult);
    }
}
