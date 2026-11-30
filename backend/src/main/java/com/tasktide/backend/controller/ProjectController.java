package com.tasktide.backend.controller;

import com.tasktide.backend.project.Project;
import com.tasktide.backend.service.ProjectService;
import com.tasktide.backend.task.Task;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
@CrossOrigin(origins = "http://localhost:5173")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @PostMapping
    public ResponseEntity<Project> createProject(@Valid @RequestBody Project project) {
        Project created = projectService.createProject(project);
        var location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.getId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    public List<Project> getProjects() {
        return projectService.getProjects();
    }

    @GetMapping("/{id}")
    public Project getProject(@PathVariable Long id) {
        return projectService.getProject(id);
    }

    @PutMapping("/{id}")
    public Project updateProject(@PathVariable Long id, @Valid @RequestBody Project project) {
        return projectService.updateProject(id, project);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProject(@PathVariable Long id) {
        projectService.deleteProject(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/tasks")
    public List<Task> getProjectTasks(@PathVariable Long id) {
        return projectService.getProjectTasks(id);
    }

    @PostMapping("/{id}/tasks/{taskId}")
    public Task linkTask(@PathVariable Long id, @PathVariable Long taskId) {
        return projectService.linkTask(id, taskId);
    }

    @DeleteMapping("/{id}/tasks/{taskId}")
    public ResponseEntity<Void> unlinkTask(@PathVariable Long id, @PathVariable Long taskId) {
        projectService.unlinkTask(id, taskId);
        return ResponseEntity.noContent().build();
    }
}
