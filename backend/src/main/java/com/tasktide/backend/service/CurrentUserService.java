package com.tasktide.backend.service;

import com.tasktide.backend.user.AppUser;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class CurrentUserService {
    public AppUser getUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof AppUser user)) {
            throw new AuthenticationCredentialsNotFoundException("Sign in to access this resource.");
        }
        return user;
    }
    public Long getUserId() { return getUser().getId(); }
}
