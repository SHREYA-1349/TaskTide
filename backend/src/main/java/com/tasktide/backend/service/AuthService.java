
package com.tasktide.backend.service;

import com.tasktide.backend.auth.AuthDtos;
import com.tasktide.backend.repository.AppUserRepository;
import com.tasktide.backend.user.AppUser;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final LegacyDataOwnershipService legacyData;

    public AuthService(
            AppUserRepository users,
            PasswordEncoder passwordEncoder,
            LegacyDataOwnershipService legacyData) {

        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.legacyData = legacyData;
    }

    @Transactional
    public AuthDtos.UserResponse register(AuthDtos.RegisterRequest request) {

        String email = request.email()
                .trim()
                .toLowerCase(java.util.Locale.ROOT);

        if (users.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException(
                    "An account with this email already exists."
            );
        }

        AppUser user = users.save(
                new AppUser(
                        request.fullName().trim(),
                        email,
                        passwordEncoder.encode(request.password())
                )
        );

        if (user.getId() == 1L) {
            legacyData.assignExistingRowsToFirstAccount(user);
        }

        return AuthDtos.UserResponse.from(user);
    }

    @Transactional
    public AuthDtos.UserResponse updateProfile(
            AppUser currentUser,
            AuthDtos.ProfileUpdateRequest request) {

        String fullName = request.fullName().trim();

        if (fullName.isEmpty()) {
            throw new IllegalArgumentException(
                    "Full name cannot be blank."
            );
        }

        AppUser user = users.findById(currentUser.getId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "The signed-in account could not be found."
                ));

        user.setFullName(fullName);
        currentUser.setFullName(fullName);

        return AuthDtos.UserResponse.from(users.save(user));
    }

    @Transactional
    public void changePassword(
            AppUser currentUser,
            AuthDtos.PasswordChangeRequest request) {

        AppUser user = users.findById(currentUser.getId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "The signed-in account could not be found."
                ));

        if (!passwordEncoder.matches(
                request.currentPassword(),
                user.getPassword())) {

            throw new IllegalArgumentException(
                    "Current password is incorrect."
            );
        }

        if (passwordEncoder.matches(
                request.newPassword(),
                user.getPassword())) {

            throw new IllegalArgumentException(
                    "Choose a new password different from your current password."
            );
        }

        String encodedPassword = passwordEncoder.encode(
                request.newPassword()
        );

        user.setPasswordHash(encodedPassword);
        currentUser.setPasswordHash(encodedPassword);

        users.save(user);
    }
}
