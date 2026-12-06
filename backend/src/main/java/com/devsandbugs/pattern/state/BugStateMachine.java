package com.devsandbugs.pattern.state;

import com.devsandbugs.enums.BugStatus;
import java.util.EnumMap;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class BugStateMachine {

    private final Map<BugStatus, BugState> stateMap = new EnumMap<>(BugStatus.class);

    public BugStateMachine() {
        register(new OpenState());
        register(new AssignedState());
        register(new InProgressState());
        register(new FixedState());
        register(new ClosedState());
        register(new ReopenedState());
    }

    private void register(BugState state) {
        stateMap.put(state.getStatus(), state);
    }

    public BugState getState(BugStatus status) {
        BugState state = stateMap.get(status);
        if (state == null) {
            throw new IllegalArgumentException("Unsupported bug status: " + status);
        }
        return state;
    }
}
