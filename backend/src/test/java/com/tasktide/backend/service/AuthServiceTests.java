package com.tasktide.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.tasktide.backend.auth.AuthDtos;
import com.tasktide.backend.repository.AppUserRepository;
import com.tasktide.backend.user.AppUser;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

class AuthServiceTests {
    @Test
    void updateProfileTrimsAndPersistsTheSignedInUsersName() {
        AppUserRepository users = mock(AppUserRepository.class);
        AppUser currentUser = mock(AppUser.class);
        AppUser storedUser = new AppUser("Old Name", "person@example.com", "hash");
        when(currentUser.getId()).thenReturn(12L);
        when(users.findById(12L)).thenReturn(Optional.of(storedUser));
        when(users.save(storedUser)).thenReturn(storedUser);

        AuthService service = new AuthService(users, mock(PasswordEncoder.class), mock(LegacyDataOwnershipService.class));
        AuthDtos.UserResponse response = service.updateProfile(currentUser,
                new AuthDtos.ProfileUpdateRequest("  New Name  "));

        assertEquals("New Name", storedUser.getFullName());
        assertEquals("New Name", response.fullName());
        verify(users).save(storedUser);
        verify(currentUser).setFullName("New Name");
    }
}
