package com.devsandbugs.controller;

import com.devsandbugs.dto.ApiDtos.*;
import com.devsandbugs.entity.User;
import com.devsandbugs.mapper.DtoMapper;
import com.devsandbugs.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final DtoMapper mapper;

    public AuthController(AuthService authService, DtoMapper mapper) {
        this.authService = authService;
        this.mapper = mapper;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/me")
    public ResponseEntity<UserSummaryDto> me(@AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(mapper.toUserDto(actor));
    }

    @PutMapping("/me")
    public ResponseEntity<UserSummaryDto> updateProfile(
        @AuthenticationPrincipal User actor,
        @Valid @RequestBody ProfileUpdateRequest request
    ) {
        return ResponseEntity.ok(authService.updateOwnProfile(actor, request));
    }
}
