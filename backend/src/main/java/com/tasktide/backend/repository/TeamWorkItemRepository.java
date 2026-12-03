package com.tasktide.backend.repository;

import com.tasktide.backend.team.TeamWorkItem;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TeamWorkItemRepository extends JpaRepository<TeamWorkItem, Long> {
    List<TeamWorkItem> findByTeam_IdOrderByCreatedAtDesc(Long teamId);
    Optional<TeamWorkItem> findByIdAndTeam_Id(Long id, Long teamId);
    long countByTeam_IdAndAssignee_IdAndStatusNot(Long teamId, Long assigneeId, String status);
    void deleteByTeam_Id(Long teamId);
}
