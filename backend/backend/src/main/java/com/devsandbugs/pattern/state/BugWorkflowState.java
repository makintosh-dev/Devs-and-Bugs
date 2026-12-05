package com.devsandbugs.pattern.state;

import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.enums.Role;
import java.util.List;

/**
 * State Pattern: Contract for each Bug lifecycle state.
 */
public interface BugWorkflowState {
    BugStatus getStatus();
    List<BugStatus> getAllowedNextStatuses();
    void validateTransition(BugStatus targetStatus, Role actorRole, boolean isAssignee, boolean hasAssignee);
    List<BugStatus> getPermittedNextStatusesForActor(Role actorRole, boolean isAssignee, boolean hasAssignee);
}
