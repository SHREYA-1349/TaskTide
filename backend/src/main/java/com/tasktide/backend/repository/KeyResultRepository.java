package com.tasktide.backend.repository;

import com.tasktide.backend.goal.KeyResult;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface KeyResultRepository extends JpaRepository<KeyResult, Long> {
    List<KeyResult> findByGoal_IdOrderByIdAsc(Long goalId);
    Optional<KeyResult> findByIdAndGoal_Id(Long id, Long goalId);
    void deleteByGoal_Id(Long goalId);
}
