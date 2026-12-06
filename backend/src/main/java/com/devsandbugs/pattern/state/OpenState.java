package com.devsandbugs.pattern.state;

import com.devsandbugs.enums.BugStatus;
import java.util.List;

public class OpenState extends AbstractBugState {
    public OpenState() {
        super(BugStatus.OPEN, List.of(BugStatus.ASSIGNED));
    }
}
