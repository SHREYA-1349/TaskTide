package com.tasktide.backend.controller;

import com.tasktide.backend.habit.Habit;
import com.tasktide.backend.habit.HabitCompletion;
import com.tasktide.backend.service.HabitService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.List;

@RestController
@RequestMapping("/api/habits")
@CrossOrigin(origins = "http://localhost:5173")
public class HabitController {
    private final HabitService habitService;

    public HabitController(HabitService habitService) { this.habitService = habitService; }

    @PostMapping
    public ResponseEntity<Habit> createHabit(@Valid @RequestBody Habit habit) {
        Habit created = habitService.createHabit(habit);
        var location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(created.getId()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    public List<Habit> getHabits() { return habitService.getHabits(); }

    @GetMapping("/{id}")
    public Habit getHabit(@PathVariable Long id) { return habitService.getHabit(id); }

    @PutMapping("/{id}")
    public Habit updateHabit(@PathVariable Long id, @Valid @RequestBody Habit habit) { return habitService.updateHabit(id, habit); }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteHabit(@PathVariable Long id) {
        habitService.deleteHabit(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/completions")
    public List<HabitCompletion> getCompletions(@PathVariable Long id) { return habitService.getCompletions(id); }

    @PostMapping("/{id}/completions")
    public ResponseEntity<HabitCompletion> createCompletion(@PathVariable Long id, @Valid @RequestBody HabitCompletion completion) {
        HabitCompletion created = habitService.createCompletion(id, completion);
        var location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{completionId}").buildAndExpand(created.getId()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @DeleteMapping("/{id}/completions/{completionId}")
    public ResponseEntity<Void> deleteCompletion(@PathVariable Long id, @PathVariable Long completionId) {
        habitService.deleteCompletion(id, completionId);
        return ResponseEntity.noContent().build();
    }
}
