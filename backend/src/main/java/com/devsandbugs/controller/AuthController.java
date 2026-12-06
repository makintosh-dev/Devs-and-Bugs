package com.devsandbugs.controller;

import com.devsandbugs.dto.AuthDtos.LoginRequest;
import com.devsandbugs.dto.AuthDtos.LoginResponse;
import com.devsandbugs.dto.AuthDtos.ProfileUpdateRequest;
import com.devsandbugs.dto.UserDtos.UserDto;
import com.devsandbugs.entity.User;
import com.devsandbugs.mapper.EntityMapper;
import com.devsandbugs.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final EntityMapper mapper;

    public AuthController(AuthService authService, EntityMapper mapper) {
        this.authService = authService;
        this.mapper = mapper;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/me")
    public ResponseEntity<UserDto> me(@AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(mapper.toUserDto(actor));
    }

    @PutMapping("/me")
    public ResponseEntity<UserDto> updateProfile(
        @AuthenticationPrincipal User actor,
        @Valid @RequestBody ProfileUpdateRequest request
    ) {
        return ResponseEntity.ok(authService.updateOwnProfile(actor, request));
    }
}
