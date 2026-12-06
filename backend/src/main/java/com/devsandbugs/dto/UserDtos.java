package com.devsandbugs.dto;

import com.devsandbugs.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class UserDtos {
    private UserDtos() {}

    public record UserDto(
        Long id,
        String name,
        String email,
        Role role,
        boolean active,
        Instant createdAt
    ) {}

    public record CreateUserRequest(
        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 120, message = "Name must be at least 2 characters")
        String name,
        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        String email,
        @NotBlank(message = "Password is required")
        @Size(min = 6, max = 100, message = "Password must be at least 6 characters")
        String password,
        @NotNull(message = "Role is required")
        Role role
    ) {}

    public record UpdateUserRequest(
        @Size(min = 2, max = 120, message = "Name must be at least 2 characters")
        String name,
        @Email(message = "Invalid email format")
        String email,
        Role role,
        @Size(min = 6, max = 100, message = "Password must be at least 6 characters")
        String password
    ) {}

    public record UserStatusRequest(
        @NotNull(message = "Active flag is required")
        Boolean active
    ) {}
}
