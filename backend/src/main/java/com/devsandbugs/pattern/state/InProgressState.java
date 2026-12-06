package com.devsandbugs.pattern.state;

import com.devsandbugs.enums.BugStatus;
import java.util.List;

public class InProgressState extends AbstractBugState {
    public InProgressState() {
        super(BugStatus.IN_PROGRESS, List.of(BugStatus.FIXED));
    }
}
