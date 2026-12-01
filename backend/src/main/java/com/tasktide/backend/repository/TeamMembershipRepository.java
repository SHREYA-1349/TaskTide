package com.tasktide.backend.repository;

import com.tasktide.backend.team.TeamMembership;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TeamMembershipRepository extends JpaRepository<TeamMembership, Long> {
    List<TeamMembership> findByUser_IdOrderByJoinedAtDesc(Long userId);
    List<TeamMembership> findByTeam_IdOrderByJoinedAtAsc(Long teamId);
    Optional<TeamMembership> findByTeam_IdAndUser_Id(Long teamId, Long userId);
    boolean existsByTeam_IdAndUser_Id(Long teamId, Long userId);
    long countByTeam_Id(Long teamId);
    void deleteByTeam_IdAndUser_Id(Long teamId, Long userId);
    void deleteByTeam_Id(Long teamId);
}
