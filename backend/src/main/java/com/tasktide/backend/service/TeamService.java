package com.tasktide.backend.service;

import com.tasktide.backend.repository.AppUserRepository;
import com.tasktide.backend.repository.TeamMembershipRepository;
import com.tasktide.backend.repository.TeamRepository;
import com.tasktide.backend.repository.TeamWorkItemRepository;
import com.tasktide.backend.team.Team;
import com.tasktide.backend.team.TeamDtos;
import com.tasktide.backend.team.TeamMembership;
import com.tasktide.backend.user.AppUser;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TeamService {
    private static final String OWNER_ROLE = "OWNER";
    private static final String MEMBER_ROLE = "MEMBER";

    private final TeamRepository teams;
    private final TeamMembershipRepository memberships;
    private final TeamWorkItemRepository workItems;
    private final AppUserRepository users;
    private final CurrentUserService currentUser;

    public TeamService(TeamRepository teams, TeamMembershipRepository memberships,
                       TeamWorkItemRepository workItems,
                       AppUserRepository users, CurrentUserService currentUser) {
        this.teams = teams;
        this.memberships = memberships;
        this.workItems = workItems;
        this.users = users;
        this.currentUser = currentUser;
    }

    @Transactional
    public TeamDtos.TeamResponse create(TeamDtos.TeamRequest request) {
        AppUser owner = currentUser.getUser();
        Team team = teams.save(new Team(request.name(), request.description(), owner));
        memberships.save(new TeamMembership(team, owner, OWNER_ROLE));
        return teamResponse(team, owner.getId());
    }

    @Transactional(readOnly = true)
    public List<TeamDtos.TeamResponse> listMine() {
        Long userId = currentUser.getUserId();
        return memberships.findByUser_IdOrderByJoinedAtDesc(userId).stream()
                .map(membership -> teamResponse(membership.getTeam(), userId)).toList();
    }

    @Transactional(readOnly = true)
    public TeamDtos.TeamDetailsResponse get(Long teamId) {
        Long userId = currentUser.getUserId();
        Team team = requireMembership(teamId, userId).getTeam();
        return new TeamDtos.TeamDetailsResponse(teamResponse(team, userId), memberResponses(teamId));
    }

    @Transactional
    public TeamDtos.TeamResponse update(Long teamId, TeamDtos.TeamRequest request) {
        Long userId = currentUser.getUserId();
        Team team = requireOwner(teamId, userId).getTeam();
        team.setName(request.name());
        team.setDescription(request.description());
        return teamResponse(teams.save(team), userId);
    }

    @Transactional
    public void delete(Long teamId) {
        Long userId = currentUser.getUserId();
        Team team = requireOwner(teamId, userId).getTeam();
        workItems.deleteByTeam_Id(teamId);
        memberships.deleteByTeam_Id(teamId);
        teams.delete(team);
    }

    @Transactional(readOnly = true)
    public List<TeamDtos.MemberResponse> getMembers(Long teamId) {
        requireMembership(teamId, currentUser.getUserId());
        return memberResponses(teamId);
    }

    @Transactional
    public TeamDtos.MemberResponse updateMyCapacity(Long teamId, TeamDtos.CapacityRequest request) {
        TeamMembership membership = requireMembership(teamId, currentUser.getUserId());
        membership.setWeeklyCapacityMinutes(request.weeklyCapacityMinutes());
        return memberResponse(memberships.save(membership));
    }

    @Transactional
    public void clearMyCapacity(Long teamId) {
        TeamMembership membership = requireMembership(teamId, currentUser.getUserId());
        membership.setWeeklyCapacityMinutes(null);
        memberships.save(membership);
    }

    @Transactional
    public TeamDtos.MemberResponse addMember(Long teamId, TeamDtos.AddMemberRequest request) {
        Long ownerId = currentUser.getUserId();
        requireOwner(teamId, ownerId);
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        AppUser user = users.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("No Task Tide account exists for that email."));
        if (memberships.existsByTeam_IdAndUser_Id(teamId, user.getId())) {
            throw new TeamConflictException("That account is already a member of this team.");
        }
        Team team = teams.findById(teamId).orElseThrow(() -> new TeamNotFoundException(teamId));
        TeamMembership membership = memberships.save(new TeamMembership(team, user, MEMBER_ROLE));
        return memberResponse(membership);
    }

    @Transactional
    public void removeMember(Long teamId, Long memberUserId) {
        requireOwner(teamId, currentUser.getUserId());
        Team team = teams.findById(teamId).orElseThrow(() -> new TeamNotFoundException(teamId));
        if (team.getOwner().getId().equals(memberUserId)) {
            throw new TeamConflictException("The team owner cannot be removed. Delete the team to close it.");
        }
        if (!memberships.existsByTeam_IdAndUser_Id(teamId, memberUserId)) {
            throw new TeamNotFoundException(teamId);
        }
        if (workItems.countByTeam_IdAndAssignee_IdAndStatusNot(teamId, memberUserId, "COMPLETED") > 0) {
            throw new TeamConflictException("Reassign or complete this member's open work items before removing them.");
        }
        memberships.deleteByTeam_IdAndUser_Id(teamId, memberUserId);
    }

    private TeamMembership requireMembership(Long teamId, Long userId) {
        return memberships.findByTeam_IdAndUser_Id(teamId, userId)
                .orElseThrow(() -> new TeamNotFoundException(teamId));
    }

    private TeamMembership requireOwner(Long teamId, Long userId) {
        TeamMembership membership = requireMembership(teamId, userId);
        if (!OWNER_ROLE.equals(membership.getRole())) throw new TeamPermissionException();
        return membership;
    }

    private TeamDtos.TeamResponse teamResponse(Team team, Long userId) {
        return new TeamDtos.TeamResponse(team.getId(), team.getName(), team.getDescription(),
                Math.toIntExact(memberships.countByTeam_Id(team.getId())),
                team.getOwner().getId().equals(userId), team.getCreatedAt());
    }

    private List<TeamDtos.MemberResponse> memberResponses(Long teamId) {
        return memberships.findByTeam_IdOrderByJoinedAtAsc(teamId).stream().map(this::memberResponse).toList();
    }

    private TeamDtos.MemberResponse memberResponse(TeamMembership membership) {
        AppUser user = membership.getUser();
        return new TeamDtos.MemberResponse(user.getId(), user.getFullName(), user.getEmail(),
                membership.getRole(), membership.getJoinedAt(), membership.getWeeklyCapacityMinutes());
    }
}
