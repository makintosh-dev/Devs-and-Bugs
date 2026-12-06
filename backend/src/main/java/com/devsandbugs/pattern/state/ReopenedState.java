package com.devsandbugs.pattern.state;

import com.devsandbugs.enums.BugStatus;
import java.util.List;

public class ReopenedState extends AbstractBugState {
    public ReopenedState() {
        super(BugStatus.REOPENED, List.of(BugStatus.IN_PROGRESS));
    }
}
