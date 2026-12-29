package com.cloudpay.application.service;

import com.cloudpay.application.dto.auth.AuthResponse;
import com.cloudpay.application.mapper.UserDtoMapper;
import com.cloudpay.domain.exception.DomainException;
import com.cloudpay.domain.model.User;
import com.cloudpay.infrastructure.security.CloudPayUserId;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
public class AuthService {
    private final UserService users;
    private final UserDtoMapper mapper;

    public AuthService(UserService users, UserDtoMapper mapper) {
        this.users = users;
        this.mapper = mapper;
    }

    @Transactional
    public AuthResponse sync(Jwt jwt) {
        UUID id;
        try {
            id = CloudPayUserId.fromSubject(jwt.getSubject());
        } catch (IllegalArgumentException ex) {
            throw new DomainException("Invalid authenticated user");
        }

        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            throw new DomainException("Clerk session must include an email claim");
        }
        String name = jwt.getClaimAsString("full_name");
        if (name == null || name.isBlank()) name = email.substring(0, email.indexOf('@'));
        String phone = jwt.getClaimAsString("phone");
        User user = users.ensureProfile(id, email, name, phone);
        long expiresIn = jwt.getExpiresAt() == null
            ? 0
            : Math.max(0, Duration.between(Instant.now(), jwt.getExpiresAt()).getSeconds());
        return new AuthResponse(null, null, "bearer", expiresIn, mapper.toResponse(user));
    }
}
