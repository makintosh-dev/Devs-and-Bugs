package com.devsandbugs.pattern.state;

import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.enums.Role;
import com.devsandbugs.exception.ForbiddenBusinessException;
import com.devsandbugs.exception.InvalidWorkflowTransitionException;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class BugStateRegistry {

    private final Map<BugStatus, BugWorkflowState> states = new EnumMap<>(BugStatus.class);

    public BugStateRegistry() {
        register(new BaseState(BugStatus.OPEN, List.of(BugStatus.ASSIGNED)));
        register(new BaseState(BugStatus.ASSIGNED, List.of(BugStatus.IN_PROGRESS)));
        register(new BaseState(BugStatus.IN_PROGRESS, List.of(BugStatus.FIXED)));
        register(new BaseState(BugStatus.FIXED, List.of(BugStatus.CLOSED, BugStatus.REOPENED)));
        register(new BaseState(BugStatus.CLOSED, List.of()));
        register(new BaseState(BugStatus.REOPENED, List.of(BugStatus.IN_PROGRESS)));
    }

    private void register(BugWorkflowState state) {
        states.put(state.getStatus(), state);
    }

    public BugWorkflowState getState(BugStatus status) {
        BugWorkflowState state = states.get(status);
        if (state == null) {
            throw new IllegalArgumentException("Unknown status: " + status);
        }
        return state;
    }

    private static class BaseState implements BugWorkflowState {
        private final BugStatus status;
        private final List<BugStatus> allowedNext;

        BaseState(BugStatus status, List<BugStatus> allowedNext) {
            this.status = status;
            this.allowedNext = allowedNext;
        }

        @Override
        public BugStatus getStatus() {
            return status;
        }

        @Override
        public List<BugStatus> getAllowedNextStatuses() {
            return allowedNext;
        }

        @Override
        public void validateTransition(BugStatus targetStatus, Role actorRole, boolean isAssignee, boolean hasAssignee) {
            if (!allowedNext.contains(targetStatus)) {
                throw new InvalidWorkflowTransitionException(
                    "Invalid workflow transition from " + status + " to " + targetStatus
                );
            }

            if (targetStatus == BugStatus.ASSIGNED) {
                if (actorRole != Role.ADMIN && actorRole != Role.MANAGER) {
                    throw new ForbiddenBusinessException("Only managers or admins can assign bugs.");
                }
                if (!hasAssignee) {
                    throw new InvalidWorkflowTransitionException("Cannot transition to ASSIGNED without an assignee.");
                }
                return;
            }

            if (targetStatus == BugStatus.IN_PROGRESS || targetStatus == BugStatus.FIXED) {
                boolean permitted = actorRole == Role.ADMIN || actorRole == Role.MANAGER || (actorRole == Role.MEMBER && isAssignee);
                if (!permitted) {
                    throw new ForbiddenBusinessException("Only the assigned developer or a manager can move this bug to " + targetStatus);
                }
                return;
            }

            if (targetStatus == BugStatus.CLOSED || targetStatus == BugStatus.REOPENED) {
                if (actorRole != Role.ADMIN && actorRole != Role.MANAGER) {
                    throw new ForbiddenBusinessException("Only authorized managers or admins can close or reopen bugs.");
                }
            }
        }

        @Override
        public List<BugStatus> getPermittedNextStatusesForActor(Role actorRole, boolean isAssignee, boolean hasAssignee) {
            return allowedNext.stream()
                .filter(target -> {
                    try {
                        validateTransition(target, actorRole, isAssignee, hasAssignee);
                        return true;
                    } catch (RuntimeException ex) {
                        return false;
                    }
                })
                .toList();
        }
    }
}
