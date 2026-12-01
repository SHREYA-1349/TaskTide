package com.tasktide.backend.repository;

import com.tasktide.backend.goal.Goal;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GoalRepository extends JpaRepository<Goal, Long> {
    java.util.List<Goal> findByOwner_Id(Long ownerId);
    java.util.Optional<Goal> findByIdAndOwner_Id(Long id, Long ownerId);
}
