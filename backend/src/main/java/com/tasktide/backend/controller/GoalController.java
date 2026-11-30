package com.tasktide.backend.controller;

import com.tasktide.backend.goal.Goal;
import com.tasktide.backend.goal.KeyResult;
import com.tasktide.backend.service.GoalService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.List;

@RestController
@RequestMapping("/api/goals")
@CrossOrigin(origins = "http://localhost:5173")
public class GoalController {
    private final GoalService goalService;

    public GoalController(GoalService goalService) { this.goalService = goalService; }

    @PostMapping
    public ResponseEntity<Goal> createGoal(@Valid @RequestBody Goal goal) {
        Goal created = goalService.createGoal(goal);
        var location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(created.getId()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    public List<Goal> getGoals() { return goalService.getGoals(); }

    @GetMapping("/{id}")
    public Goal getGoal(@PathVariable Long id) { return goalService.getGoal(id); }

    @PutMapping("/{id}")
    public Goal updateGoal(@PathVariable Long id, @Valid @RequestBody Goal goal) { return goalService.updateGoal(id, goal); }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteGoal(@PathVariable Long id) {
        goalService.deleteGoal(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/key-results")
    public List<KeyResult> getKeyResults(@PathVariable Long id) { return goalService.getKeyResults(id); }

    @PostMapping("/{id}/key-results")
    public ResponseEntity<KeyResult> createKeyResult(@PathVariable Long id, @Valid @RequestBody KeyResult keyResult) {
        KeyResult created = goalService.createKeyResult(id, keyResult);
        var location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{keyResultId}").buildAndExpand(created.getId()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}/key-results/{keyResultId}")
    public KeyResult updateKeyResult(@PathVariable Long id, @PathVariable Long keyResultId, @Valid @RequestBody KeyResult keyResult) {
        return goalService.updateKeyResult(id, keyResultId, keyResult);
    }

    @DeleteMapping("/{id}/key-results/{keyResultId}")
    public ResponseEntity<Void> deleteKeyResult(@PathVariable Long id, @PathVariable Long keyResultId) {
        goalService.deleteKeyResult(id, keyResultId);
        return ResponseEntity.noContent().build();
    }
}
