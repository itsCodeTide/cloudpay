package com.cloudpay.infrastructure.web.controller;

import com.cloudpay.application.dto.auth.AuthResponse;
import com.cloudpay.application.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register() {
        return clerkOnly();
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, String>> login() {
        return clerkOnly();
    }

    @PostMapping("/refresh")
    public ResponseEntity<Map<String, String>> refresh() {
        return clerkOnly();
    }

    @PostMapping("/sync")
    public AuthResponse sync(@AuthenticationPrincipal Jwt jwt) {
        return service.sync(jwt);
    }

    private ResponseEntity<Map<String, String>> clerkOnly() {
        return ResponseEntity.status(HttpStatus.GONE)
            .body(Map.of("message", "Use Clerk sign-in at the CloudPay frontend."));
    }
}
