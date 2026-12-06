package com.devsandbugs.pattern.state;

import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.enums.Role;
import com.devsandbugs.exception.ForbiddenActionException;
import com.devsandbugs.exception.InvalidTransitionException;
import java.util.List;

public abstract class AbstractBugState implements BugState {

    private final BugStatus status;
    private final List<BugStatus> nextStatuses;

    protected AbstractBugState(BugStatus status, List<BugStatus> nextStatuses) {
        this.status = status;
        this.nextStatuses = nextStatuses;
    }

    @Override
    public BugStatus getStatus() {
        return status;
    }

    @Override
    public List<BugStatus> getAllowedNextStatuses() {
        return nextStatuses;
    }

    @Override
    public void validateTransition(BugStatus targetStatus, Role actorRole, boolean isAssignee, boolean hasAssignee) {
        if (!nextStatuses.contains(targetStatus)) {
            throw new InvalidTransitionException("Cannot move bug from " + status + " to " + targetStatus + ".");
        }

        boolean managerOrAdmin = actorRole == Role.ADMIN || actorRole == Role.MANAGER;

        if (targetStatus == BugStatus.ASSIGNED) {
            if (!managerOrAdmin) {
                throw new ForbiddenActionException("Only managers or admins can assign bugs.");
            }
            if (!hasAssignee) {
                throw new InvalidTransitionException("Pick an assignee before moving a bug to ASSIGNED.");
            }
            return;
        }

        if (targetStatus == BugStatus.IN_PROGRESS || targetStatus == BugStatus.FIXED) {
            if (!managerOrAdmin && !(actorRole == Role.MEMBER && isAssignee)) {
                throw new ForbiddenActionException("Only the assigned developer or a manager can update bug progress.");
            }
            return;
        }

        if ((targetStatus == BugStatus.CLOSED || targetStatus == BugStatus.REOPENED) && !managerOrAdmin) {
            throw new ForbiddenActionException("Only managers or admins can close or reopen bugs.");
        }
    }

    @Override
    public List<BugStatus> getPermittedNextStatusesForActor(Role actorRole, boolean isAssignee, boolean hasAssignee) {
        return nextStatuses.stream()
            .filter(next -> {
                try {
                    validateTransition(next, actorRole, isAssignee, hasAssignee);
                    return true;
                } catch (RuntimeException ex) {
                    return false;
                }
            })
            .toList();
    }
}
