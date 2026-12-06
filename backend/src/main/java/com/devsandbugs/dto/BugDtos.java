package com.devsandbugs.dto;

import com.devsandbugs.enums.BugPriority;
import com.devsandbugs.enums.BugSeverity;
import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.enums.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class BugDtos {
    private BugDtos() {}

    public record BugDto(
        Long id,
        String bugKey,
        String title,
        String description,
        Long projectId,
        String projectName,
        Long reportedById,
        String reportedByName,
        Long assignedToId,
        String assignedToName,
        BugSeverity severity,
        BugPriority priority,
        BugStatus status,
        List<BugStatus> allowedNextStatuses,
        Instant createdAt,
        Instant updatedAt
    ) {}

    public record CreateBugRequest(
        @NotBlank(message = "Bug title cannot be empty")
        @Size(max = 255, message = "Bug title is too long")
        String title,
        @NotBlank(message = "Bug description cannot be empty")
        String description,
        @NotNull(message = "Project ID is required")
        Long projectId,
        @NotNull(message = "Severity is required")
        BugSeverity severity,
        @NotNull(message = "Priority is required")
        BugPriority priority
    ) {}

    public record UpdateBugRequest(
        @Size(min = 1, max = 255, message = "Bug title must be between 1 and 255 characters")
        String title,
        String description,
        BugSeverity severity,
        BugPriority priority
    ) {}

    public record AssignBugRequest(
        @NotNull(message = "Assignee ID is required")
        Long assigneeId
    ) {}

    public record ChangeStatusRequest(
        @NotNull(message = "Target status is required")
        BugStatus status
    ) {}

    public record PriorityRecommendationRequest(
        @NotNull(message = "Severity is required")
        BugSeverity severity,
        String title,
        String description,
        String strategy
    ) {}

    public record PriorityRecommendationDto(
        BugPriority recommendedPriority,
        String strategyUsed,
        String rationale
    ) {}

    public record CommentRequest(
        @NotBlank(message = "Comment content cannot be empty")
        String content
    ) {}

    public record CommentDto(
        Long id,
        Long bugId,
        Long userId,
        String userName,
        Role userRole,
        String content,
        Instant createdAt
    ) {}

    public record BugHistoryDto(
        Long id,
        Long bugId,
        Long changedById,
        String changedByName,
        String fieldName,
        String oldValue,
        String newValue,
        Instant changedAt
    ) {}
}
