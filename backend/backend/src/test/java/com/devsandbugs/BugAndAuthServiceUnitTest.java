package com.devsandbugs;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.devsandbugs.dto.ApiDtos.*;
import com.devsandbugs.entity.*;
import com.devsandbugs.enums.*;
import com.devsandbugs.exception.*;
import com.devsandbugs.mapper.DtoMapper;
import com.devsandbugs.pattern.state.BugStateRegistry;
import com.devsandbugs.pattern.strategy.KeywordUrgencyPriorityStrategy;
import com.devsandbugs.pattern.strategy.SeverityBasedPriorityStrategy;
import com.devsandbugs.repository.*;
import com.devsandbugs.security.JwtService;
import com.devsandbugs.service.AuthService;
import com.devsandbugs.service.BugService;
import com.devsandbugs.service.ProjectService;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class BugAndAuthServiceUnitTest {

    @Mock private UserRepository userRepository;
    @Mock private ProjectRepository projectRepository;
    @Mock private ProjectMemberRepository memberRepository;
    @Mock private BugRepository bugRepository;
    @Mock private BugHistoryRepository historyRepository;
    @Mock private ApplicationEventPublisher eventPublisher;

    private PasswordEncoder passwordEncoder;
    private AuthService authService;
    private BugService bugService;

    @BeforeEach
    void setup() {
        passwordEncoder = new BCryptPasswordEncoder();
        DtoMapper mapper = new DtoMapper();
        JwtService jwtService = new JwtService("test-secret-key-for-junit-unit-tests-2026-xyz", 3600000);
        authService = new AuthService(userRepository, passwordEncoder, jwtService, mapper);
        ProjectService projectService = new ProjectService(projectRepository, memberRepository, userRepository, bugRepository, mapper);
        bugService = new BugService(
            bugRepository, projectRepository, memberRepository, userRepository, historyRepository,
            new BugStateRegistry(),
            Map.of(
                "KEYWORD_URGENCY", new KeywordUrgencyPriorityStrategy(),
                "SEVERITY_BASELINE", new SeverityBasedPriorityStrategy()
            ),
            eventPublisher, projectService, mapper
        );
    }

    @Test
    void loginRejectsInvalidPasswordAndDeactivatedUsers() {
        User activeUser = new User();
        activeUser.setId(1L);
        activeUser.setEmail("dev@devsandbugs.local");
        activeUser.setPasswordHash(passwordEncoder.encode("Secret@123"));
        activeUser.setRole(Role.MEMBER);
        activeUser.setActive(true);

        when(userRepository.findByEmailIgnoreCase("dev@devsandbugs.local")).thenReturn(Optional.of(activeUser));

        assertThrows(BadCredentialsException.class, () ->
            authService.login(new LoginRequest("dev@devsandbugs.local", "WrongPass"))
        );

        activeUser.setActive(false);
        assertThrows(ForbiddenBusinessException.class, () ->
            authService.login(new LoginRequest("dev@devsandbugs.local", "Secret@123"))
        );
    }

    @Test
    void assignBugRejectsNonProjectMember() {
        User manager = new User();
        manager.setId(2L);
        manager.setRole(Role.MANAGER);
        manager.setActive(true);

        User nonMember = new User();
        nonMember.setId(6L);
        nonMember.setName("Outsider");
        nonMember.setRole(Role.MEMBER);
        nonMember.setActive(true);

        Project project = new Project();
        project.setId(1L);
        project.setName("Core");

        Bug bug = new Bug();
        bug.setId(10L);
        bug.setProject(project);
        bug.setStatus(BugStatus.OPEN);

        when(bugRepository.findById(10L)).thenReturn(Optional.of(bug));
        when(memberRepository.existsByProjectIdAndUserId(1L, 2L)).thenReturn(true);
        when(userRepository.findById(6L)).thenReturn(Optional.of(nonMember));
        when(memberRepository.existsByProjectIdAndUserId(1L, 6L)).thenReturn(false);

        assertThrows(BadRequestBusinessException.class, () -> bugService.assignBug(manager, 10L, 6L));
        verify(bugRepository, never()).save(any());
    }
}
