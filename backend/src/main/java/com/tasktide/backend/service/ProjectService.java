package com.tasktide.backend.service;

import com.tasktide.backend.project.Project;
import com.tasktide.backend.repository.ProjectRepository;
import com.tasktide.backend.repository.TaskRepository;
import com.tasktide.backend.task.Task;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;

    public ProjectService(ProjectRepository projectRepository, TaskRepository taskRepository) {
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
    }

    public Project createProject(Project project) {
        return projectRepository.save(project);
    }

    public List<Project> getProjects() {
        return projectRepository.findAll();
    }

    public Project getProject(Long id) {
        return findProject(id);
    }

    public Project updateProject(Long id, Project updates) {
        Project project = findProject(id);
        project.setName(updates.getName());
        project.setDescription(updates.getDescription());
        project.setCategory(updates.getCategory());
        project.setStatus(updates.getStatus());
        project.setTargetDate(updates.getTargetDate());
        return projectRepository.save(project);
    }

    @Transactional
    public void deleteProject(Long id) {
        Project project = findProject(id);
        List<Task> linkedTasks = taskRepository.findByProject_Id(id);
        linkedTasks.forEach(task -> task.setProject(null));
        taskRepository.saveAll(linkedTasks);
        projectRepository.delete(project);
    }

    public List<Task> getProjectTasks(Long id) {
        findProject(id);
        return taskRepository.findByProject_Id(id);
    }

    @Transactional
    public Task linkTask(Long projectId, Long taskId) {
        Project project = findProject(projectId);
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new TaskNotFoundException(taskId));
        task.setProject(project);
        return taskRepository.save(task);
    }

    @Transactional
    public void unlinkTask(Long projectId, Long taskId) {
        findProject(projectId);
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new TaskNotFoundException(taskId));
        if (task.getProject() == null || !projectId.equals(task.getProject().getId())) {
            throw new ProjectTaskNotFoundException(projectId, taskId);
        }
        task.setProject(null);
        taskRepository.save(task);
    }

    private Project findProject(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ProjectNotFoundException(id));
    }
}
