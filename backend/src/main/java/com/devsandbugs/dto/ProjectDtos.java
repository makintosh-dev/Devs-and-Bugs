package com.devsandbugs.dto;

import com.devsandbugs.enums.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class ProjectDtos {
    private ProjectDtos() {}

    public record ProjectMemberDto(
        Long id,
        Long projectId,
        Long userId,
        String userName,
        String userEmail,
        Role userRole,
        boolean userActive,
        Instant joinedAt
    ) {}

    public record ProjectDto(
        Long id,
        String name,
        String description,
        Long createdById,
        String createdByName,
        boolean active,
        Instant createdAt,
        long memberCount,
        long openBugCount,
        long totalBugCount,
        List<ProjectMemberDto> members
    ) {}

    public record CreateProjectRequest(
        @NotBlank(message = "Project name is required")
        @Size(min = 2, max = 150, message = "Project name must be at least 2 characters")
        String name,
        @NotBlank(message = "Project description is required")
        String description
    ) {}

    public record UpdateProjectRequest(
        @Size(min = 2, max = 150, message = "Project name must be at least 2 characters")
        String name,
        String description,
        Boolean active
    ) {}

    public record AddMemberRequest(
        @NotNull(message = "User ID is required")
        Long userId
    ) {}
}
