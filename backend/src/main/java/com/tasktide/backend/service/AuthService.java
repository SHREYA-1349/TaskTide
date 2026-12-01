package com.tasktide.backend.service;

import com.tasktide.backend.auth.AuthDtos;
import com.tasktide.backend.repository.AppUserRepository;
import com.tasktide.backend.user.AppUser;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final LegacyDataOwnershipService legacyData;
    public AuthService(AppUserRepository users, PasswordEncoder passwordEncoder, LegacyDataOwnershipService legacyData) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.legacyData = legacyData;
    }
    public AuthDtos.UserResponse register(AuthDtos.RegisterRequest request) {
        String email = request.email().trim().toLowerCase(java.util.Locale.ROOT);
        if (users.existsByEmailIgnoreCase(email)) throw new IllegalArgumentException("An account with this email already exists.");
        AppUser user = users.save(new AppUser(request.fullName().trim(), email, passwordEncoder.encode(request.password())));
        if (user.getId() == 1L) legacyData.assignExistingRowsToFirstAccount(user);
        return AuthDtos.UserResponse.from(user);
    }
}
