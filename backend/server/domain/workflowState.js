import { BugStatus, Role } from './types.js';

export class InvalidWorkflowTransitionError extends Error {
  constructor(currentStatus, targetStatus) {
    super(`Cannot move bug from ${currentStatus} to ${targetStatus}.`);
    this.statusCode = 400;
    this.name = 'InvalidWorkflowTransitionError';
  }
}

export class UnauthorizedWorkflowActionError extends Error {
  constructor(message) {
    super(message);
    this.statusCode = 403;
    this.name = 'UnauthorizedWorkflowActionError';
  }
}

// State pattern: each status knows what states come next and who is allowed to move it
class BugState {
  constructor(status, nextStates) {
    this.status = status;
    this.nextStates = nextStates;
  }

  getAllowedNextStatuses() {
    return this.nextStates;
  }

  canActorPerform(targetStatus, actorRole, isAssignee, hasAssignee) {
    const isManagerOrAdmin = actorRole === Role.ADMIN || actorRole === Role.MANAGER;

    if (targetStatus === BugStatus.ASSIGNED) {
      if (!isManagerOrAdmin) {
        return { allowed: false, reason: 'Only managers or admins can assign bugs.' };
      }
      if (!hasAssignee) {
        return { allowed: false, reason: 'Pick an assignee before moving to ASSIGNED.' };
      }
      return { allowed: true };
    }

    if (targetStatus === BugStatus.IN_PROGRESS || targetStatus === BugStatus.FIXED) {
      if (isManagerOrAdmin || (actorRole === Role.MEMBER && isAssignee)) {
        return { allowed: true };
      }
      return {
        allowed: false,
        reason: 'Only the assigned developer or a manager can update progress.',
      };
    }

    if (targetStatus === BugStatus.CLOSED || targetStatus === BugStatus.REOPENED) {
      if (isManagerOrAdmin) {
        return { allowed: true };
      }
      return {
        allowed: false,
        reason: 'Only managers or admins can close or reopen bugs.',
      };
    }

    return { allowed: false, reason: 'Unsupported status.' };
  }

  validateTransition(targetStatus, actorRole, isAssignee, hasAssignee) {
    if (!this.nextStates.includes(targetStatus)) {
      throw new InvalidWorkflowTransitionError(this.status, targetStatus);
    }

    const check = this.canActorPerform(targetStatus, actorRole, isAssignee, hasAssignee);
    if (!check.allowed) {
      // missing assignee is a bad request (400), not a permission error (403)
      if (
        targetStatus === BugStatus.ASSIGNED &&
        !hasAssignee &&
        (actorRole === Role.ADMIN || actorRole === Role.MANAGER)
      ) {
        throw new InvalidWorkflowTransitionError(this.status, targetStatus);
      }
      throw new UnauthorizedWorkflowActionError(check.reason || 'Not allowed to change status.');
    }
  }

  getPermittedNextStatusesForActor(actorRole, isAssignee, hasAssignee) {
    return this.nextStates.filter(
      (next) => this.canActorPerform(next, actorRole, isAssignee, hasAssignee).allowed
    );
  }
}

const STATES = {
  [BugStatus.OPEN]: new BugState(BugStatus.OPEN, [BugStatus.ASSIGNED]),
  [BugStatus.ASSIGNED]: new BugState(BugStatus.ASSIGNED, [BugStatus.IN_PROGRESS]),
  [BugStatus.IN_PROGRESS]: new BugState(BugStatus.IN_PROGRESS, [BugStatus.FIXED]),
  [BugStatus.FIXED]: new BugState(BugStatus.FIXED, [BugStatus.CLOSED, BugStatus.REOPENED]),
  [BugStatus.CLOSED]: new BugState(BugStatus.CLOSED, []),
  [BugStatus.REOPENED]: new BugState(BugStatus.REOPENED, [BugStatus.IN_PROGRESS]),
};

export function getWorkflowState(status) {
  const state = STATES[status];
  if (!state) {
    throw new Error(`Unknown bug status: ${status}`);
  }
  return state;
}
