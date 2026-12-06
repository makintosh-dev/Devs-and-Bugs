package com.devsandbugs.pattern.state;

import com.devsandbugs.enums.BugStatus;
import java.util.List;

public class ClosedState extends AbstractBugState {
    public ClosedState() {
        super(BugStatus.CLOSED, List.of());
    }
}
