package com.devsandbugs.service;

import com.devsandbugs.dto.BugDtos.BugDto;
import com.devsandbugs.dto.DashboardDtos.*;
import com.devsandbugs.entity.Bug;
import com.devsandbugs.entity.BugHistory;
import com.devsandbugs.entity.Project;
import com.devsandbugs.entity.User;
import com.devsandbugs.enums.BugPriority;
import com.devsandbugs.enums.BugSeverity;
import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.enums.Role;
import com.devsandbugs.mapper.EntityMapper;
import com.devsandbugs.repository.BugHistoryRepository;
import com.devsandbugs.repository.BugRepository;
import com.devsandbugs.repository.ProjectRepository;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private final ProjectRepository projectRepository;
    private final BugRepository bugRepository;
    private final BugHistoryRepository historyRepository;
    private final BugService bugService;

    public DashboardService(
        ProjectRepository projectRepository,
        BugRepository bugRepository,
        BugHistoryRepository historyRepository,
        BugService bugService
    ) {
        this.projectRepository = projectRepository;
        this.bugRepository = bugRepository;
        this.historyRepository = historyRepository;
        this.bugService = bugService;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDto getSummary(User actor) {
        List<Project> projects = actor.getRole() == Role.ADMIN
            ? projectRepository.findAll()
            : projectRepository.findAccessibleByUserId(actor.getId());
        List<Long> projectIds = projects.stream().map(Project::getId).toList();

        List<Bug> bugs = projectIds.isEmpty()
            ? List.of()
            : bugRepository.findAll().stream()
                .filter(b -> projectIds.contains(b.getProject().getId()))
                .toList();

        List<StatusCountDto> statusBreakdown = Arrays.stream(BugStatus.values())
            .map(s -> new StatusCountDto(s, bugs.stream().filter(b -> b.getStatus() == s).count()))
            .toList();

        List<PriorityCountDto> priorityBreakdown = Arrays.stream(BugPriority.values())
            .map(p -> new PriorityCountDto(p, bugs.stream().filter(b -> b.getPriority() == p).count()))
            .toList();

        List<ProjectStatsDto> projectStats = getProjectStats(actor);

        List<BugHistory> history = actor.getRole() == Role.ADMIN
            ? historyRepository.findTop8ByOrderByChangedAtDesc()
            : (projectIds.isEmpty() ? List.of() : historyRepository.findTop8ByBugProjectIdInOrderByChangedAtDesc(projectIds));

        List<RecentActivityDto> recentActivity = history.stream()
            .map(h -> new RecentActivityDto(
                h.getId(),
                h.getBug().getId(),
                EntityMapper.formatBugKey(h.getBug().getId()),
                h.getBug().getTitle(),
                h.getChangedBy().getName(),
                h.getFieldName(),
                h.getOldValue(),
                h.getNewValue(),
                h.getChangedAt()
            ))
            .toList();

        List<BugDto> assignedBugs = bugs.stream()
            .filter(b -> b.getAssignedTo() != null
                && b.getAssignedTo().getId().equals(actor.getId())
                && b.getStatus() != BugStatus.CLOSED)
            .sorted(Comparator.comparing(Bug::getUpdatedAt).reversed())
            .limit(6)
            .map(b -> bugService.toDto(b, actor))
            .toList();

        long criticalOrHigh = bugs.stream()
            .filter(b -> b.getStatus() != BugStatus.CLOSED
                && (b.getSeverity() == BugSeverity.CRITICAL || b.getSeverity() == BugSeverity.HIGH))
            .count();

        long assignedToMe = bugs.stream()
            .filter(b -> b.getAssignedTo() != null
                && b.getAssignedTo().getId().equals(actor.getId())
                && b.getStatus() != BugStatus.CLOSED)
            .count();

        long unassigned = bugs.stream()
            .filter(b -> b.getAssignedTo() == null && b.getStatus() != BugStatus.CLOSED)
            .count();

        return new DashboardSummaryDto(
            projects.size(),
            projects.stream().filter(Project::isActive).count(),
            bugs.size(),
            criticalOrHigh,
            assignedToMe,
            unassigned,
            statusBreakdown,
            priorityBreakdown,
            projectStats,
            recentActivity,
            assignedBugs
        );
    }

    @Transactional(readOnly = true)
    public List<StatusCountDto> getBugStatusBreakdown(User actor) {
        return getSummary(actor).statusBreakdown();
    }

    @Transactional(readOnly = true)
    public List<ProjectStatsDto> getProjectStats(User actor) {
        List<Project> projects = actor.getRole() == Role.ADMIN
            ? projectRepository.findAll()
            : projectRepository.findAccessibleByUserId(actor.getId());

        return projects.stream().map(p -> {
            List<Bug> bugs = bugRepository.findByProjectId(p.getId());
            return new ProjectStatsDto(
                p.getId(),
                p.getName(),
                p.isActive(),
                bugs.size(),
                bugs.stream().filter(b -> b.getStatus() == BugStatus.OPEN || b.getStatus() == BugStatus.REOPENED).count(),
                bugs.stream().filter(b -> b.getStatus() == BugStatus.ASSIGNED || b.getStatus() == BugStatus.IN_PROGRESS).count(),
                bugs.stream().filter(b -> b.getStatus() == BugStatus.FIXED).count(),
                bugs.stream().filter(b -> b.getStatus() == BugStatus.CLOSED).count(),
                bugs.stream().filter(b -> b.getStatus() != BugStatus.CLOSED
                    && (b.getSeverity() == BugSeverity.CRITICAL || b.getSeverity() == BugSeverity.HIGH)).count()
            );
        }).toList();
    }
}
