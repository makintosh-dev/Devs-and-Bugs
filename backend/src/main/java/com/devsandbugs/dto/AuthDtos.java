package com.devsandbugs.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        String email,
        @NotBlank(message = "Password is required")
        String password
    ) {}

    public record LoginResponse(String token, UserDtos.UserDto user) {}

    public record ProfileUpdateRequest(
        @Size(min = 2, max = 120, message = "Name must be between 2 and 120 characters")
        String name,
        String currentPassword,
        @Size(min = 6, max = 100, message = "New password must be at least 6 characters")
        String newPassword
    ) {}
}
