package com.devsandbugs.pattern.state;

import com.devsandbugs.enums.BugStatus;
import java.util.List;

public class FixedState extends AbstractBugState {
    public FixedState() {
        super(BugStatus.FIXED, List.of(BugStatus.CLOSED, BugStatus.REOPENED));
    }
}
