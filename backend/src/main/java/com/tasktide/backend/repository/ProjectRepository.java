package com.tasktide.backend.repository;

import com.tasktide.backend.project.Project;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    java.util.List<Project> findByOwner_Id(Long ownerId);
    java.util.Optional<Project> findByIdAndOwner_Id(Long id, Long ownerId);
}
