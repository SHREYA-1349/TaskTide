package com.tasktide.backend.controller;

import com.tasktide.backend.service.TeamService;
import com.tasktide.backend.team.TeamDtos;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/teams")
@CrossOrigin(origins = "http://localhost:5173")
public class TeamController {
    private final TeamService teamService;

    public TeamController(TeamService teamService) { this.teamService = teamService; }

    @PostMapping
    public ResponseEntity<TeamDtos.TeamResponse> create(@Valid @RequestBody TeamDtos.TeamRequest request) {
        TeamDtos.TeamResponse created = teamService.create(request);
        var location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    public List<TeamDtos.TeamResponse> listMine() { return teamService.listMine(); }

    @GetMapping("/{teamId}")
    public TeamDtos.TeamDetailsResponse get(@PathVariable Long teamId) { return teamService.get(teamId); }

    @PutMapping("/{teamId}")
    public TeamDtos.TeamResponse update(@PathVariable Long teamId,
                                        @Valid @RequestBody TeamDtos.TeamRequest request) {
        return teamService.update(teamId, request);
    }

    @DeleteMapping("/{teamId}")
    public ResponseEntity<Void> delete(@PathVariable Long teamId) {
        teamService.delete(teamId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{teamId}/members")
    public List<TeamDtos.MemberResponse> getMembers(@PathVariable Long teamId) {
        return teamService.getMembers(teamId);
    }

    @PostMapping("/{teamId}/members")
    public ResponseEntity<TeamDtos.MemberResponse> addMember(@PathVariable Long teamId,
                                                              @Valid @RequestBody TeamDtos.AddMemberRequest request) {
        TeamDtos.MemberResponse created = teamService.addMember(teamId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @DeleteMapping("/{teamId}/members/{memberUserId}")
    public ResponseEntity<Void> removeMember(@PathVariable Long teamId, @PathVariable Long memberUserId) {
        teamService.removeMember(teamId, memberUserId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{teamId}/members/me/capacity")
    public TeamDtos.MemberResponse updateMyCapacity(@PathVariable Long teamId,
                                                     @Valid @RequestBody TeamDtos.CapacityRequest request) {
        return teamService.updateMyCapacity(teamId, request);
    }

    @DeleteMapping("/{teamId}/members/me/capacity")
    public ResponseEntity<Void> clearMyCapacity(@PathVariable Long teamId) {
        teamService.clearMyCapacity(teamId);
        return ResponseEntity.noContent().build();
    }
}
