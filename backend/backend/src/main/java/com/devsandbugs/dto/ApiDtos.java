package com.devsandbugs.dto;

import com.devsandbugs.enums.BugPriority;
import com.devsandbugs.enums.BugSeverity;
import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class ApiDtos {
    private ApiDtos() {}

    public record LoginRequest(
        @NotBlank(message = "Email is required") @Email(message = "Invalid email format") String email,
        @NotBlank(message = "Password is required") String password
    ) {}

    public record UserSummaryDto(
        Long id, String name, String email, Role role, boolean active, Instant createdAt
    ) {}

    public record LoginResponse(String token, UserSummaryDto user) {}

    public record ProfileUpdateRequest(
        @Size(min = 2, max = 120) String name,
        String currentPassword,
        @Size(min = 6, max = 100) String newPassword
    ) {}

    public record CreateUserRequest(
        @NotBlank @Size(min = 2, max = 120) String name,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 6, max = 100) String password,
        @NotNull Role role
    ) {}

    public record UpdateUserRequest(
        @Size(min = 2, max = 120) String name,
        @Email String email,
        Role role,
        @Size(min = 6, max = 100) String password
    ) {}

    public record UserStatusRequest(@NotNull Boolean active) {}

    public record ProjectMemberDto(
        Long id, Long projectId, Long userId, String userName, String userEmail,
        Role userRole, boolean userActive, Instant joinedAt
    ) {}

    public record ProjectDto(
        Long id, String name, String description, Long createdById, String createdByName,
        boolean active, Instant createdAt, long memberCount, long openBugCount,
        long totalBugCount, List<ProjectMemberDto> members
    ) {}

    public record ProjectRequest(
        @NotBlank @Size(min = 2, max = 150) String name,
        @NotBlank String description,
        Boolean active
    ) {}

    public record AddMemberRequest(@NotNull Long userId) {}

    public record CreateBugRequest(
        @NotBlank(message = "Bug title cannot be empty") @Size(max = 255) String title,
        @NotBlank(message = "Bug description cannot be empty") String description,
        @NotNull(message = "Project ID is required") Long projectId,
        @NotNull(message = "Severity is required") BugSeverity severity,
        @NotNull(message = "Priority is required") BugPriority priority
    ) {}

    public record UpdateBugRequest(
        @Size(min = 1, max = 255) String title,
        String description,
        BugSeverity severity,
        BugPriority priority
    ) {}

    public record AssignBugRequest(@NotNull Long assigneeId) {}

    public record ChangeStatusRequest(@NotNull BugStatus status) {}

    public record BugDto(
        Long id, String bugKey, String title, String description, Long projectId,
        String projectName, Long reportedById, String reportedByName,
        Long assignedToId, String assignedToName, BugSeverity severity,
        BugPriority priority, BugStatus status, List<BugStatus> allowedNextStatuses,
        Instant createdAt, Instant updatedAt
    ) {}

    public record PriorityRecommendationRequest(
        @NotNull BugSeverity severity,
        String title,
        String description,
        String strategy
    ) {}

    public record PriorityRecommendationDto(
        BugPriority recommendedPriority, String strategyUsed, String rationale
    ) {}

    public record CommentRequest(@NotBlank(message = "Comment content cannot be empty") String content) {}

    public record CommentDto(
        Long id, Long bugId, Long userId, String userName, Role userRole,
        String content, Instant createdAt
    ) {}

    public record BugHistoryDto(
        Long id, Long bugId, Long changedById, String changedByName,
        String fieldName, String oldValue, String newValue, Instant changedAt
    ) {}

    public record StatusCountDto(BugStatus status, long count) {}
    public record PriorityCountDto(BugPriority priority, long count) {}

    public record ProjectStatsDto(
        Long projectId, String projectName, boolean active, long totalBugs,
        long openBugs, long inProgressBugs, long fixedBugs, long closedBugs,
        long criticalOrHighBugs
    ) {}

    public record RecentActivityDto(
        Long id, Long bugId, String bugKey, String bugTitle, String changedByName,
        String fieldName, String oldValue, String newValue, Instant changedAt
    ) {}

    public record DashboardSummaryDto(
        long totalProjects, long activeProjects, long totalBugs,
        long criticalAndHighBugs, long assignedToMeCount, long unassignedBugsCount,
        List<StatusCountDto> statusBreakdown, List<PriorityCountDto> priorityBreakdown,
        List<ProjectStatsDto> projectStats, List<RecentActivityDto> recentActivity,
        List<BugDto> assignedBugs
    ) {}

    public record PageResponse<T>(
        List<T> content, int page, int size, long totalElements, int totalPages
    ) {}

    public record ApiErrorResponse(
        int status, String error, String message, Instant timestamp
    ) {}
}
