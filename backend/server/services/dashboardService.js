import { BugPriority, BugSeverity, BugStatus } from '../domain/types.js';
import { BugService, formatBugKey } from './bugService.js';
import { ProjectService } from './projectService.js';

export class DashboardService {
  constructor(store) {
    this.store = store;
    this.projectService = new ProjectService(store);
    this.bugService = new BugService(store);
  }

  getSummary(actorId, actorRole) {
    const accessibleProjects = this.store.projects.filter((p) =>
      this.projectService.canAccessProject(p.id, actorId, actorRole)
    );
    const accessibleProjectIds = new Set(accessibleProjects.map((p) => p.id));
    const accessibleBugs = this.store.bugs.filter((b) =>
      accessibleProjectIds.has(b.projectId)
    );

    const statusBreakdown = this.getBugStatusBreakdown(actorId, actorRole);

    const priorityBreakdown = Object.values(BugPriority).map((priority) => ({
      priority,
      count: accessibleBugs.filter((b) => b.priority === priority).length,
    }));

    const projectStats = this.getProjectStats(actorId, actorRole);

    const accessibleBugMap = new Map(accessibleBugs.map((b) => [b.id, b]));
    const recentActivity = this.store.bugHistory
      .filter((h) => accessibleBugMap.has(h.bugId))
      .sort((a, b) => b.changedAt.localeCompare(a.changedAt))
      .slice(0, 8)
      .map((h) => {
        const bug = accessibleBugMap.get(h.bugId);
        const user = this.store.users.find((u) => u.id === h.changedById);
        return {
          id: h.id,
          bugId: h.bugId,
          bugKey: formatBugKey(h.bugId),
          bugTitle: bug.title,
          changedByName: user ? user.name : 'System',
          fieldName: h.fieldName,
          oldValue: h.oldValue,
          newValue: h.newValue,
          changedAt: h.changedAt,
        };
      });

    const assignedBugs = accessibleBugs
      .filter((b) => b.assignedToId === actorId && b.status !== BugStatus.CLOSED)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 6)
      .map((b) => this.bugService.toBugDto(b, actorId, actorRole));

    const criticalAndHighBugs = accessibleBugs.filter(
      (b) =>
        b.status !== BugStatus.CLOSED &&
        (b.severity === BugSeverity.CRITICAL || b.severity === BugSeverity.HIGH)
    ).length;

    const assignedToMeCount = accessibleBugs.filter(
      (b) => b.assignedToId === actorId && b.status !== BugStatus.CLOSED
    ).length;

    const unassignedBugsCount = accessibleBugs.filter(
      (b) => b.assignedToId === null && b.status !== BugStatus.CLOSED
    ).length;

    return {
      totalProjects: accessibleProjects.length,
      activeProjects: accessibleProjects.filter((p) => p.active).length,
      totalBugs: accessibleBugs.length,
      criticalAndHighBugs,
      assignedToMeCount,
      unassignedBugsCount,
      statusBreakdown,
      priorityBreakdown,
      projectStats,
      recentActivity,
      assignedBugs,
    };
  }

  getBugStatusBreakdown(actorId, actorRole) {
    const accessibleBugs = this.store.bugs.filter((b) =>
      this.projectService.canAccessProject(b.projectId, actorId, actorRole)
    );

    return Object.values(BugStatus).map((status) => ({
      status,
      count: accessibleBugs.filter((b) => b.status === status).length,
    }));
  }

  getProjectStats(actorId, actorRole) {
    const accessibleProjects = this.store.projects.filter((p) =>
      this.projectService.canAccessProject(p.id, actorId, actorRole)
    );

    return accessibleProjects.map((project) => {
      const bugs = this.store.bugs.filter((b) => b.projectId === project.id);
      return {
        projectId: project.id,
        projectName: project.name,
        active: project.active,
        totalBugs: bugs.length,
        openBugs: bugs.filter(
          (b) => b.status === BugStatus.OPEN || b.status === BugStatus.REOPENED
        ).length,
        inProgressBugs: bugs.filter(
          (b) => b.status === BugStatus.ASSIGNED || b.status === BugStatus.IN_PROGRESS
        ).length,
        fixedBugs: bugs.filter((b) => b.status === BugStatus.FIXED).length,
        closedBugs: bugs.filter((b) => b.status === BugStatus.CLOSED).length,
        criticalOrHighBugs: bugs.filter(
          (b) =>
            b.status !== BugStatus.CLOSED &&
            (b.severity === BugSeverity.CRITICAL || b.severity === BugSeverity.HIGH)
        ).length,
      };
    });
  }
}
