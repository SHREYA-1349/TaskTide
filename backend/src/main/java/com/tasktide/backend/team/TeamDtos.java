package com.tasktide.backend.team;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.List;

public final class TeamDtos {
    private TeamDtos() { }

    public record TeamRequest(@NotBlank @Size(max = 80) String name,
                              @Size(max = 500) String description) { }

    public record AddMemberRequest(@NotBlank @Email @Size(max = 254) String email) { }

    public record TeamResponse(Long id, String name, String description, int memberCount,
                               boolean currentUserOwner, LocalDateTime createdAt) { }

    public record MemberResponse(Long userId, String fullName, String email, String role,
                                 LocalDateTime joinedAt) { }

    public record TeamDetailsResponse(TeamResponse team, List<MemberResponse> members) { }
}
