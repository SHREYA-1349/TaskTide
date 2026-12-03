package com.tasktide.backend.team;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalDateTime;

public final class TeamWorkItemDtos {
    private TeamWorkItemDtos() { }

    public record WorkItemRequest(@NotBlank @Size(max = 150) String title,
                                  @Size(max = 1000) String description,
                                  LocalDate dueDate,
                                  @Min(5) @Max(1440) Integer estimatedDurationMinutes,
                                  @NotBlank @Pattern(regexp = "LOW|MEDIUM|HIGH") String priority,
                                  @NotBlank @Pattern(regexp = "TODO|IN_PROGRESS|COMPLETED") String status,
                                  @NotNull Long assigneeUserId) { }

    public record StatusRequest(@NotBlank @Pattern(regexp = "TODO|IN_PROGRESS|COMPLETED") String status) { }

    public record WorkItemResponse(Long id, Long teamId, String title, String description,
                                   LocalDate dueDate, Integer estimatedDurationMinutes,
                                   String priority, String status, Long assigneeUserId,
                                   String assigneeName, String assigneeEmail,
                                   Long createdByUserId, String createdByName,
                                   LocalDateTime createdAt, LocalDateTime updatedAt) { }
}
