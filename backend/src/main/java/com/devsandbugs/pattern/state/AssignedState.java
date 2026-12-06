package com.devsandbugs.pattern.state;

import com.devsandbugs.enums.BugStatus;
import java.util.List;

public class AssignedState extends AbstractBugState {
    public AssignedState() {
        super(BugStatus.ASSIGNED, List.of(BugStatus.IN_PROGRESS));
    }
}
