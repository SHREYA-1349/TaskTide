
package com.tasktide.backend.auth;

import com.tasktide.backend.user.AppUser;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank
            @Size(max = 100)
            String fullName,

            @NotBlank
            @Email
            @Size(max = 254)
            String email,

            @NotBlank
            @Size(min = 8, max = 72)
            String password
    ) {
    }

    public record LoginRequest(
            @NotBlank
            @Email
            @Size(max = 254)
            String email,

            @NotBlank
            String password
    ) {
    }

    public record ProfileUpdateRequest(
            @NotBlank
            @Size(max = 100)
            String fullName
    ) {
    }

    public record PasswordChangeRequest(
            @NotBlank
            String currentPassword,

            @NotBlank
            @Size(min = 8, max = 72)
            String newPassword
    ) {
    }

    public record UserResponse(
            Long id,
            String fullName,
            String email,
            LocalDateTime createdAt
    ) {
        public static UserResponse from(AppUser user) {
            return new UserResponse(
                    user.getId(),
                    user.getFullName(),
                    user.getEmail(),
                    user.getCreatedAt()
            );
        }
    }

    public record CsrfResponse(String token) {
    }
}
