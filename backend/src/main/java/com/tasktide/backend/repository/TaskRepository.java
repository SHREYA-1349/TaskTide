
package com.tasktide.backend.repository;

import com.tasktide.backend.task.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByProject_Id(Long projectId);
    List<Task> findByProject_IdAndOwner_Id(Long projectId, Long ownerId);
    List<Task> findByOwner_Id(Long ownerId);
    java.util.Optional<Task> findByIdAndOwner_Id(Long id, Long ownerId);
    boolean existsByIdAndOwner_Id(Long id, Long ownerId);
}
