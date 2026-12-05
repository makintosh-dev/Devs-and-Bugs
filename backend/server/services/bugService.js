import {
  BugPriority,
  BugSeverity,
  BugStatus,
  Role,
} from '../domain/types.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../domain/errors.js';
import {
  PriorityStrategyContext,
  resolvePriorityStrategy,
} from '../domain/priorityStrategy.js';
import { getWorkflowState } from '../domain/workflowState.js';
import { ProjectService } from './projectService.js';

const PRIORITY_RANK = {
  [BugPriority.URGENT]: 4,
  [BugPriority.HIGH]: 3,
  [BugPriority.MEDIUM]: 2,
  [BugPriority.LOW]: 1,
};

const SEVERITY_RANK = {
  [BugSeverity.CRITICAL]: 4,
  [BugSeverity.HIGH]: 3,
  [BugSeverity.MEDIUM]: 2,
  [BugSeverity.LOW]: 1,
};

export function formatBugKey(id) {
  return `BUG-${String(id).padStart(3, '0')}`;
}

export class BugService {
  constructor(store) {
    this.store = store;
    this.projectService = new ProjectService(store);
  }

  toBugDto(bug, actorId, actorRole) {
    const project = this.store.projects.find((p) => p.id === bug.projectId);
    const reporter = this.store.users.find((u) => u.id === bug.reportedById);
    const assignee = bug.assignedToId
      ? this.store.users.find((u) => u.id === bug.assignedToId)
      : null;

    const workflowState = getWorkflowState(bug.status);
    const allowedNextStatuses = workflowState.getPermittedNextStatusesForActor(
      actorRole,
      bug.assignedToId === actorId,
      bug.assignedToId !== null
    );

    return {
      id: bug.id,
      bugKey: formatBugKey(bug.id),
      title: bug.title,
      description: bug.description,
      projectId: bug.projectId,
      projectName: project ? project.name : 'Unknown Project',
      reportedById: bug.reportedById,
      reportedByName: reporter ? reporter.name : 'Unknown',
      assignedToId: bug.assignedToId,
      assignedToName: assignee ? assignee.name : null,
      severity: bug.severity,
      priority: bug.priority,
      status: bug.status,
      allowedNextStatuses,
      createdAt: bug.createdAt,
      updatedAt: bug.updatedAt,
    };
  }

  recommendPriority(input) {
    const severity = input.severity ?? BugSeverity.MEDIUM;
    if (!Object.values(BugSeverity).includes(severity)) {
      throw new BadRequestError('Invalid severity value.');
    }
    const strategy = resolvePriorityStrategy(input.strategy);
    const context = new PriorityStrategyContext(strategy);
    return context.execute(severity, input.title ?? '', input.description ?? '');
  }

  listBugs(actorId, actorRole, query = {}) {
    let filtered = this.store.bugs.filter((bug) =>
      this.projectService.canAccessProject(bug.projectId, actorId, actorRole)
    );

    if (query.projectId !== undefined) {
      if (!this.projectService.canAccessProject(query.projectId, actorId, actorRole)) {
        throw new ForbiddenError('You do not have access to this project.');
      }
      filtered = filtered.filter((b) => b.projectId === query.projectId);
    }

    if (query.status) {
      filtered = filtered.filter((b) => b.status === query.status);
    }
    if (query.severity) {
      filtered = filtered.filter((b) => b.severity === query.severity);
    }
    if (query.priority) {
      filtered = filtered.filter((b) => b.priority === query.priority);
    }
    if (query.assignedToId !== undefined) {
      filtered = filtered.filter((b) => b.assignedToId === query.assignedToId);
    }

    if (query.search && String(query.search).trim().length > 0) {
      const term = String(query.search).trim().toLowerCase();
      filtered = filtered.filter((b) => {
        const key = formatBugKey(b.id).toLowerCase();
        return (
          key.includes(term) ||
          String(b.id) === term ||
          b.title.toLowerCase().includes(term) ||
          b.description.toLowerCase().includes(term)
        );
      });
    }

    const sortBy = query.sortBy ?? 'updatedAt';
    const sortDir = query.sortDir ?? 'desc';
    const dirMultiplier = sortDir === 'asc' ? 1 : -1;

    filtered = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'id':
          return (a.id - b.id) * dirMultiplier;
        case 'priority':
          return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * dirMultiplier;
        case 'severity':
          return (SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]) * dirMultiplier;
        case 'status':
          return a.status.localeCompare(b.status) * dirMultiplier;
        case 'createdAt':
          return a.createdAt.localeCompare(b.createdAt) * dirMultiplier;
        case 'updatedAt':
        default:
          return a.updatedAt.localeCompare(b.updatedAt) * dirMultiplier;
      }
    });

    const page = Math.max(0, Number.isFinite(query.page) ? Number(query.page) : 0);
    const size = Math.min(100, Math.max(1, Number.isFinite(query.size) ? Number(query.size) : 10));
    const totalElements = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / size));
    const start = page * size;
    const pageContent = filtered.slice(start, start + size);

    return {
      content: pageContent.map((b) => this.toBugDto(b, actorId, actorRole)),
      page,
      size,
      totalElements,
      totalPages,
    };
  }

  listProjectBugs(actorId, actorRole, projectId, query = {}) {
    const project = this.store.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new NotFoundError(`Project #${projectId} not found.`);
    }
    if (!this.projectService.canAccessProject(projectId, actorId, actorRole)) {
      throw new ForbiddenError('You do not have access to this project.');
    }
    return this.listBugs(actorId, actorRole, { ...query, projectId });
  }

  listMyAssignedBugs(actorId, actorRole, status) {
    let assigned = this.store.bugs.filter((b) => b.assignedToId === actorId);
    if (status) {
      assigned = assigned.filter((b) => b.status === status);
    }
    return assigned
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((b) => this.toBugDto(b, actorId, actorRole));
  }

  getBugDetails(bugId, actorId, actorRole) {
    const bug = this.store.bugs.find((b) => b.id === bugId);
    if (!bug) {
      throw new NotFoundError(`Bug #${bugId} not found.`);
    }

    if (!this.projectService.canAccessProject(bug.projectId, actorId, actorRole)) {
      throw new ForbiddenError('You do not have permission to view bugs in this project.');
    }

    return this.toBugDto(bug, actorId, actorRole);
  }

  createBug(actorId, actorRole, input) {
    const title = String(input.title ?? '').trim();
    const description = String(input.description ?? '').trim();
    const projectId = Number(input.projectId);

    if (!title) {
      throw new BadRequestError('Bug title cannot be empty.');
    }
    if (!description) {
      throw new BadRequestError('Bug description cannot be empty.');
    }
    if (!Number.isFinite(projectId)) {
      throw new BadRequestError('A valid projectId is required.');
    }

    const project = this.store.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new NotFoundError(`Project #${projectId} not found.`);
    }
    if (!project.active) {
      throw new BadRequestError('Cannot report bugs to a deactivated project.');
    }

    if (!this.projectService.canAccessProject(projectId, actorId, actorRole)) {
      throw new ForbiddenError('You must be a member of the project to report bugs.');
    }

    const severity = input.severity ?? BugSeverity.MEDIUM;
    if (!Object.values(BugSeverity).includes(severity)) {
      throw new BadRequestError('Invalid bug severity.');
    }

    const priority = input.priority ?? BugPriority.MEDIUM;
    if (!Object.values(BugPriority).includes(priority)) {
      throw new BadRequestError('Invalid bug priority.');
    }

    const now = new Date().toISOString();
    const bug = {
      id: this.store.sequences.bug++,
      title,
      description,
      projectId,
      reportedById: actorId,
      assignedToId: null,
      severity,
      priority,
      status: BugStatus.OPEN,
      createdAt: now,
      updatedAt: now,
    };

    this.store.bugs.push(bug);
    return this.toBugDto(bug, actorId, actorRole);
  }

  updateBug(actorId, actorRole, bugId, input) {
    const bug = this.store.bugs.find((b) => b.id === bugId);
    if (!bug) {
      throw new NotFoundError(`Bug #${bugId} not found.`);
    }

    if (!this.projectService.canAccessProject(bug.projectId, actorId, actorRole)) {
      throw new ForbiddenError('You do not have access to this project.');
    }

    const isAuthorizedEditor =
      actorRole === Role.ADMIN ||
      actorRole === Role.MANAGER ||
      bug.reportedById === actorId;

    if (!isAuthorizedEditor) {
      throw new ForbiddenError('Only the reporter, project manager, or admin can edit bug details.');
    }

    const now = new Date().toISOString();

    if (input.title !== undefined) {
      const title = String(input.title).trim();
      if (!title) {
        throw new BadRequestError('Bug title cannot be empty.');
      }
      bug.title = title;
    }

    if (input.description !== undefined) {
      const description = String(input.description).trim();
      if (!description) {
        throw new BadRequestError('Bug description cannot be empty.');
      }
      bug.description = description;
    }

    if (input.severity !== undefined) {
      if (!Object.values(BugSeverity).includes(input.severity)) {
        throw new BadRequestError('Invalid severity value.');
      }
      if (input.severity !== bug.severity) {
        const oldVal = bug.severity;
        bug.severity = input.severity;
        this.store.eventBus.publish({
          bugId: bug.id,
          changedById: actorId,
          fieldName: 'severity',
          oldValue: oldVal,
          newValue: bug.severity,
          changedAt: now,
        });
      }
    }

    if (input.priority !== undefined) {
      if (!Object.values(BugPriority).includes(input.priority)) {
        throw new BadRequestError('Invalid priority value.');
      }
      if (input.priority !== bug.priority) {
        const oldVal = bug.priority;
        bug.priority = input.priority;
        this.store.eventBus.publish({
          bugId: bug.id,
          changedById: actorId,
          fieldName: 'priority',
          oldValue: oldVal,
          newValue: bug.priority,
          changedAt: now,
        });
      }
    }

    bug.updatedAt = now;
    return this.toBugDto(bug, actorId, actorRole);
  }

  assignBug(actorId, actorRole, bugId, assigneeIdInput) {
    const bug = this.store.bugs.find((b) => b.id === bugId);
    if (!bug) {
      throw new NotFoundError(`Bug #${bugId} not found.`);
    }

    const canAssign =
      actorRole === Role.ADMIN ||
      (actorRole === Role.MANAGER && this.projectService.isMember(bug.projectId, actorId));

    if (!canAssign) {
      throw new ForbiddenError('Only authorized project managers or admins can assign bugs.');
    }

    if (bug.status === BugStatus.CLOSED) {
      throw new BadRequestError('Cannot assign a CLOSED bug. Reopen it first.');
    }

    const assigneeId = Number(assigneeIdInput);
    const assignee = this.store.users.find((u) => u.id === assigneeId);
    if (!assignee) {
      throw new NotFoundError(`Assignee user #${assigneeId} not found.`);
    }

    if (!assignee.active) {
      throw new BadRequestError('Assignee must be an active user.');
    }

    if (!this.projectService.isMember(bug.projectId, assigneeId)) {
      throw new BadRequestError(
        `User "${assignee.name}" is not a member of project #${bug.projectId} and cannot be assigned this bug.`
      );
    }

    const now = new Date().toISOString();
    const previousAssignee = bug.assignedToId
      ? this.store.users.find((u) => u.id === bug.assignedToId)?.name ?? 'Unknown'
      : 'Unassigned';

    if (bug.assignedToId !== assigneeId) {
      bug.assignedToId = assigneeId;
      this.store.eventBus.publish({
        bugId: bug.id,
        changedById: actorId,
        fieldName: 'assigned_to',
        oldValue: previousAssignee,
        newValue: assignee.name,
        changedAt: now,
      });
    }

    if (bug.status === BugStatus.OPEN) {
      const state = getWorkflowState(bug.status);
      state.validateTransition(BugStatus.ASSIGNED, actorRole, false, true);
      bug.status = BugStatus.ASSIGNED;
      this.store.eventBus.publish({
        bugId: bug.id,
        changedById: actorId,
        fieldName: 'status',
        oldValue: BugStatus.OPEN,
        newValue: BugStatus.ASSIGNED,
        changedAt: now,
      });
    }

    bug.updatedAt = now;
    return this.toBugDto(bug, actorId, actorRole);
  }

  changeStatus(actorId, actorRole, bugId, targetStatus) {
    const bug = this.store.bugs.find((b) => b.id === bugId);
    if (!bug) {
      throw new NotFoundError(`Bug #${bugId} not found.`);
    }

    if (!this.projectService.canAccessProject(bug.projectId, actorId, actorRole)) {
      throw new ForbiddenError('You do not have access to this project.');
    }

    if (!targetStatus || !Object.values(BugStatus).includes(targetStatus)) {
      throw new BadRequestError('Invalid target status value.');
    }

    const currentState = getWorkflowState(bug.status);
    currentState.validateTransition(
      targetStatus,
      actorRole,
      bug.assignedToId === actorId,
      bug.assignedToId !== null
    );

    const now = new Date().toISOString();
    const oldStatus = bug.status;
    bug.status = targetStatus;
    bug.updatedAt = now;

    this.store.eventBus.publish({
      bugId: bug.id,
      changedById: actorId,
      fieldName: 'status',
      oldValue: oldStatus,
      newValue: targetStatus,
      changedAt: now,
    });

    return this.toBugDto(bug, actorId, actorRole);
  }

  getBugHistory(actorId, actorRole, bugId) {
    const bug = this.store.bugs.find((b) => b.id === bugId);
    if (!bug) {
      throw new NotFoundError(`Bug #${bugId} not found.`);
    }
    if (!this.projectService.canAccessProject(bug.projectId, actorId, actorRole)) {
      throw new ForbiddenError('You do not have access to this bug history.');
    }

    return this.store.bugHistory
      .filter((h) => h.bugId === bugId)
      .sort((a, b) => b.changedAt.localeCompare(a.changedAt))
      .map((h) => {
        const user = this.store.users.find((u) => u.id === h.changedById);
        return {
          id: h.id,
          bugId: h.bugId,
          changedById: h.changedById,
          changedByName: user ? user.name : 'System',
          fieldName: h.fieldName,
          oldValue: h.oldValue,
          newValue: h.newValue,
          changedAt: h.changedAt,
        };
      });
  }
}
