package com.devsandbugs.pattern.state;

import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.enums.Role;
import java.util.List;

public interface BugState {
    BugStatus getStatus();
    List<BugStatus> getAllowedNextStatuses();
    void validateTransition(BugStatus targetStatus, Role actorRole, boolean isAssignee, boolean hasAssignee);
    List<BugStatus> getPermittedNextStatusesForActor(Role actorRole, boolean isAssignee, boolean hasAssignee);
}
