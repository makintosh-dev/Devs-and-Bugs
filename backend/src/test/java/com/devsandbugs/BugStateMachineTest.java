package com.devsandbugs;

import static org.junit.jupiter.api.Assertions.*;

import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.enums.Role;
import com.devsandbugs.exception.ForbiddenActionException;
import com.devsandbugs.exception.InvalidTransitionException;
import com.devsandbugs.pattern.state.BugStateMachine;
import org.junit.jupiter.api.Test;

class BugStateMachineTest {

    private final BugStateMachine stateMachine = new BugStateMachine();

    @Test
    void openCanMoveToAssignedOnlyByManagerOrAdminWithAssignee() {
        assertDoesNotThrow(() ->
            stateMachine.getState(BugStatus.OPEN).validateTransition(BugStatus.ASSIGNED, Role.MANAGER, false, true)
        );
        assertThrows(InvalidTransitionException.class, () ->
            stateMachine.getState(BugStatus.OPEN).validateTransition(BugStatus.ASSIGNED, Role.ADMIN, false, false)
        );
        assertThrows(InvalidTransitionException.class, () ->
            stateMachine.getState(BugStatus.OPEN).validateTransition(BugStatus.FIXED, Role.ADMIN, true, true)
        );
        assertThrows(ForbiddenActionException.class, () ->
            stateMachine.getState(BugStatus.OPEN).validateTransition(BugStatus.ASSIGNED, Role.MEMBER, true, true)
        );
    }

    @Test
    void assigneeCanMoveAssignedToInProgressAndFixed() {
        assertDoesNotThrow(() ->
            stateMachine.getState(BugStatus.ASSIGNED).validateTransition(BugStatus.IN_PROGRESS, Role.MEMBER, true, true)
        );
        assertDoesNotThrow(() ->
            stateMachine.getState(BugStatus.IN_PROGRESS).validateTransition(BugStatus.FIXED, Role.MEMBER, true, true)
        );
        assertThrows(ForbiddenActionException.class, () ->
            stateMachine.getState(BugStatus.IN_PROGRESS).validateTransition(BugStatus.FIXED, Role.MEMBER, false, true)
        );
    }

    @Test
    void fixedCanBeClosedOrReopenedOnlyByManagerOrAdmin() {
        assertDoesNotThrow(() ->
            stateMachine.getState(BugStatus.FIXED).validateTransition(BugStatus.CLOSED, Role.MANAGER, false, true)
        );
        assertDoesNotThrow(() ->
            stateMachine.getState(BugStatus.FIXED).validateTransition(BugStatus.REOPENED, Role.ADMIN, false, true)
        );
        assertThrows(ForbiddenActionException.class, () ->
            stateMachine.getState(BugStatus.FIXED).validateTransition(BugStatus.CLOSED, Role.MEMBER, true, true)
        );
        assertThrows(InvalidTransitionException.class, () ->
            stateMachine.getState(BugStatus.FIXED).validateTransition(BugStatus.ASSIGNED, Role.ADMIN, true, true)
        );
    }

    @Test
    void closedStateHasNoNextTransitions() {
        assertTrue(stateMachine.getState(BugStatus.CLOSED).getAllowedNextStatuses().isEmpty());
        assertThrows(InvalidTransitionException.class, () ->
            stateMachine.getState(BugStatus.CLOSED).validateTransition(BugStatus.REOPENED, Role.ADMIN, true, true)
        );
    }
}
