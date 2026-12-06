package com.devsandbugs.dto;

import com.devsandbugs.enums.BugPriority;
import com.devsandbugs.enums.BugStatus;
import java.time.Instant;
import java.util.List;

public final class DashboardDtos {
    private DashboardDtos() {}

    public record StatusCountDto(BugStatus status, long count) {}

    public record PriorityCountDto(BugPriority priority, long count) {}

    public record ProjectStatsDto(
        Long projectId,
        String projectName,
        boolean active,
        long totalBugs,
        long openBugs,
        long inProgressBugs,
        long fixedBugs,
        long closedBugs,
        long criticalOrHighBugs
    ) {}

    public record RecentActivityDto(
        Long id,
        Long bugId,
        String bugKey,
        String bugTitle,
        String changedByName,
        String fieldName,
        String oldValue,
        String newValue,
        Instant changedAt
    ) {}

    public record DashboardSummaryDto(
        long totalProjects,
        long activeProjects,
        long totalBugs,
        long criticalAndHighBugs,
        long assignedToMeCount,
        long unassignedBugsCount,
        List<StatusCountDto> statusBreakdown,
        List<PriorityCountDto> priorityBreakdown,
        List<ProjectStatsDto> projectStats,
        List<RecentActivityDto> recentActivity,
        List<BugDtos.BugDto> assignedBugs
    ) {}
}
