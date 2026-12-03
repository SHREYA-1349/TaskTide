package com.tasktide.backend.controller;

import com.tasktide.backend.service.TeamWorkItemService;
import com.tasktide.backend.team.TeamWorkItemDtos;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/teams/{teamId}/work-items")
@CrossOrigin(origins = "http://localhost:5173")
public class TeamWorkItemController {
    private final TeamWorkItemService workItemService;

    public TeamWorkItemController(TeamWorkItemService workItemService) { this.workItemService = workItemService; }

    @GetMapping
    public List<TeamWorkItemDtos.WorkItemResponse> list(@PathVariable Long teamId) {
        return workItemService.list(teamId);
    }

    @PostMapping
    public ResponseEntity<TeamWorkItemDtos.WorkItemResponse> create(@PathVariable Long teamId,
                                                                    @Valid @RequestBody TeamWorkItemDtos.WorkItemRequest request) {
        TeamWorkItemDtos.WorkItemResponse created = workItemService.create(teamId, request);
        var location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{itemId}")
                .buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{itemId}")
    public TeamWorkItemDtos.WorkItemResponse update(@PathVariable Long teamId, @PathVariable Long itemId,
                                                    @Valid @RequestBody TeamWorkItemDtos.WorkItemRequest request) {
        return workItemService.update(teamId, itemId, request);
    }

    @PatchMapping("/{itemId}/status")
    public TeamWorkItemDtos.WorkItemResponse updateStatus(@PathVariable Long teamId, @PathVariable Long itemId,
                                                          @Valid @RequestBody TeamWorkItemDtos.StatusRequest request) {
        return workItemService.updateStatus(teamId, itemId, request);
    }

    @DeleteMapping("/{itemId}")
    public ResponseEntity<Void> delete(@PathVariable Long teamId, @PathVariable Long itemId) {
        workItemService.delete(teamId, itemId);
        return ResponseEntity.noContent().build();
    }
}
