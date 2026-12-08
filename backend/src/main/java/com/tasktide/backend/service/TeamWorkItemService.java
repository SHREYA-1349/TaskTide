package com.tasktide.backend.service;

import com.tasktide.backend.repository.TeamMembershipRepository;
import com.tasktide.backend.repository.TeamRepository;
import com.tasktide.backend.repository.TeamWorkItemRepository;
import com.tasktide.backend.team.Team;
import com.tasktide.backend.team.TeamDtos;
import com.tasktide.backend.team.TeamMembership;
import com.tasktide.backend.team.TeamWorkItem;
import com.tasktide.backend.team.TeamWorkItemDtos;
import com.tasktide.backend.user.AppUser;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TeamWorkItemService {
    private final TeamRepository teams;
    private final TeamMembershipRepository memberships;
    private final TeamWorkItemRepository workItems;
    private final CurrentUserService currentUser;
    private final NotificationService notifications;

    public TeamWorkItemService(TeamRepository teams, TeamMembershipRepository memberships,
                               TeamWorkItemRepository workItems, CurrentUserService currentUser,
                               NotificationService notifications) {
        this.teams = teams;
        this.memberships = memberships;
        this.workItems = workItems;
        this.currentUser = currentUser;
        this.notifications = notifications;
    }

    @Transactional(readOnly = true)
    public List<TeamWorkItemDtos.WorkItemResponse> list(Long teamId) {
        requireMember(teamId);
        return workItems.findByTeam_IdOrderByCreatedAtDesc(teamId).stream().map(this::response).toList();
    }

    @Transactional
    public TeamWorkItemDtos.WorkItemResponse create(Long teamId, TeamWorkItemDtos.WorkItemRequest request) {
        requireMember(teamId);
        Long userId = currentUser.getUserId();
        TeamMembership assigneeMembership = memberships.findByTeam_IdAndUser_Id(teamId, request.assigneeUserId())
                .orElseThrow(() -> new IllegalArgumentException("The assignee must be a member of this team."));
        Team team = teams.findById(teamId).orElseThrow(() -> new TeamNotFoundException(teamId));
        AppUser creator = currentUser.getUser();
        TeamWorkItem item = new TeamWorkItem(team, request.title(), request.description(), request.dueDate(),
                request.estimatedDurationMinutes(), request.priority(), request.status(),
                assigneeMembership.getUser(), creator);
        TeamWorkItem saved = workItems.save(item);
        notifyAssignee(saved, creator);
        return response(saved);
    }

    @Transactional
    public TeamWorkItemDtos.WorkItemResponse update(Long teamId, Long itemId, TeamWorkItemDtos.WorkItemRequest request) {
        TeamMembership actorMembership = requireMember(teamId);
        TeamWorkItem item = getItem(teamId, itemId);
        Long actorId = currentUser.getUserId();
        if (!isOwner(actorMembership) && !item.getCreatedBy().getId().equals(actorId)) {
            throw new TeamWorkItemPermissionException();
        }
        Long previousAssigneeId = item.getAssignee().getId();
        TeamMembership assigneeMembership = memberships.findByTeam_IdAndUser_Id(teamId, request.assigneeUserId())
                .orElseThrow(() -> new IllegalArgumentException("The assignee must be a member of this team."));
        item.setTitle(request.title());
        item.setDescription(request.description());
        item.setDueDate(request.dueDate());
        item.setEstimatedDurationMinutes(request.estimatedDurationMinutes());
        item.setPriority(request.priority());
        item.setStatus(request.status());
        item.setAssignee(assigneeMembership.getUser());
        TeamWorkItem saved = workItems.save(item);
        if (!saved.getAssignee().getId().equals(previousAssigneeId)) notifyAssignee(saved, currentUser.getUser());
        return response(saved);
    }

    @Transactional
    public TeamWorkItemDtos.WorkItemResponse updateStatus(Long teamId, Long itemId,
                                                          TeamWorkItemDtos.StatusRequest request) {
        TeamMembership actorMembership = requireMember(teamId);
        TeamWorkItem item = getItem(teamId, itemId);
        Long actorId = currentUser.getUserId();
        boolean permitted = isOwner(actorMembership)
                || item.getCreatedBy().getId().equals(actorId)
                || item.getAssignee().getId().equals(actorId);
        if (!permitted) throw new TeamWorkItemPermissionException();
        item.setStatus(request.status());
        return response(workItems.save(item));
    }

    @Transactional
    public void delete(Long teamId, Long itemId) {
        TeamMembership actorMembership = requireMember(teamId);
        TeamWorkItem item = getItem(teamId, itemId);
        Long actorId = currentUser.getUserId();
        if (!isOwner(actorMembership) && !item.getCreatedBy().getId().equals(actorId)) {
            throw new TeamWorkItemPermissionException();
        }
        workItems.delete(item);
    }

    private TeamMembership requireMember(Long teamId) {
        return memberships.findByTeam_IdAndUser_Id(teamId, currentUser.getUserId())
                .orElseThrow(() -> new TeamNotFoundException(teamId));
    }

    private TeamWorkItem getItem(Long teamId, Long itemId) {
        return workItems.findByIdAndTeam_Id(itemId, teamId)
                .orElseThrow(() -> new TeamWorkItemNotFoundException(itemId));
    }

    private boolean isOwner(TeamMembership membership) { return "OWNER".equals(membership.getRole()); }

    private void notifyAssignee(TeamWorkItem item, AppUser actor) {
        if (!item.getAssignee().getId().equals(actor.getId())) {
            notifications.create(item.getAssignee(), "TEAM_WORK_ASSIGNED", "Team work assigned",
                    "You were assigned “" + item.getTitle() + "” in " + item.getTeam().getName() + ".",
                    "/teams");
        }
    }

    private TeamWorkItemDtos.WorkItemResponse response(TeamWorkItem item) {
        AppUser assignee = item.getAssignee();
        AppUser creator = item.getCreatedBy();
        return new TeamWorkItemDtos.WorkItemResponse(item.getId(), item.getTeam().getId(), item.getTitle(),
                item.getDescription(), item.getDueDate(), item.getEstimatedDurationMinutes(), item.getPriority(),
                item.getStatus(), assignee.getId(), assignee.getFullName(), assignee.getEmail(),
                creator.getId(), creator.getFullName(), item.getCreatedAt(), item.getUpdatedAt());
    }
}
