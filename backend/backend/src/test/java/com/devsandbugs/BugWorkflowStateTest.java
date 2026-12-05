package com.devsandbugs;

import static org.junit.jupiter.api.Assertions.*;

import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.enums.Role;
import com.devsandbugs.exception.ForbiddenBusinessException;
import com.devsandbugs.exception.InvalidWorkflowTransitionException;
import com.devsandbugs.pattern.state.BugStateRegistry;
import org.junit.jupiter.api.Test;

class BugWorkflowStateTest {

    private final BugStateRegistry registry = new BugStateRegistry();

    @Test
    void openTransitionsOnlyToAssignedByManagerOrAdmin() {
        assertDoesNotThrow(() ->
            registry.getState(BugStatus.OPEN).validateTransition(BugStatus.ASSIGNED, Role.MANAGER, false, true)
        );
        assertThrows(InvalidWorkflowTransitionException.class, () ->
            registry.getState(BugStatus.OPEN).validateTransition(BugStatus.FIXED, Role.ADMIN, true, true)
        );
        assertThrows(ForbiddenBusinessException.class, () ->
            registry.getState(BugStatus.OPEN).validateTransition(BugStatus.ASSIGNED, Role.MEMBER, true, true)
        );
    }

    @Test
    void fixedCanOnlyBeClosedOrReopenedByManagerOrAdmin() {
        assertDoesNotThrow(() ->
            registry.getState(BugStatus.FIXED).validateTransition(BugStatus.CLOSED, Role.MANAGER, false, true)
        );
        assertThrows(ForbiddenBusinessException.class, () ->
            registry.getState(BugStatus.FIXED).validateTransition(BugStatus.CLOSED, Role.MEMBER, true, true)
        );
        assertThrows(InvalidWorkflowTransitionException.class, () ->
            registry.getState(BugStatus.FIXED).validateTransition(BugStatus.ASSIGNED, Role.ADMIN, true, true)
        );
    }

    @Test
    void closedStateRejectsAllTransitions() {
        assertTrue(registry.getState(BugStatus.CLOSED).getAllowedNextStatuses().isEmpty());
        assertThrows(InvalidWorkflowTransitionException.class, () ->
            registry.getState(BugStatus.CLOSED).validateTransition(BugStatus.REOPENED, Role.ADMIN, true, true)
        );
    }
}
