package com.devsandbugs;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.devsandbugs.dto.AuthDtos.LoginRequest;
import com.devsandbugs.dto.BugDtos.CreateBugRequest;
import com.devsandbugs.dto.BugDtos.PriorityRecommendationRequest;
import com.devsandbugs.dto.DashboardDtos.DashboardSummaryDto;
import com.devsandbugs.entity.*;
import com.devsandbugs.enums.*;
import com.devsandbugs.exception.BadRequestException;
import com.devsandbugs.exception.ForbiddenActionException;
import com.devsandbugs.mapper.EntityMapper;
import com.devsandbugs.pattern.state.BugStateMachine;
import com.devsandbugs.pattern.strategy.KeywordPriorityStrategy;
import com.devsandbugs.pattern.strategy.SeverityPriorityStrategy;
import com.devsandbugs.repository.*;
import com.devsandbugs.security.JwtService;
import com.devsandbugs.service.*;
import java.time.Instant;
import java.util.List;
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
class BugAndAuthServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private ProjectRepository projectRepository;
    @Mock private ProjectMemberRepository memberRepository;
    @Mock private BugRepository bugRepository;
    @Mock private CommentRepository commentRepository;
    @Mock private BugHistoryRepository historyRepository;
    @Mock private ApplicationEventPublisher eventPublisher;

    private PasswordEncoder passwordEncoder;
    private AuthService authService;
    private BugService bugService;
    private CommentService commentService;
    private DashboardService dashboardService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        EntityMapper mapper = new EntityMapper();
        JwtService jwtService = new JwtService("test-secret-key-for-unit-tests-2026-devsandbugs", 3600000);
        authService = new AuthService(userRepository, passwordEncoder, jwtService, mapper);
        ProjectService projectService = new ProjectService(projectRepository, memberRepository, userRepository, bugRepository, mapper);
        bugService = new BugService(
            bugRepository,
            projectRepository,
            memberRepository,
            userRepository,
            historyRepository,
            new BugStateMachine(),
            Map.of(
                "KEYWORD_URGENCY", new KeywordPriorityStrategy(),
                "SEVERITY_BASELINE", new SeverityPriorityStrategy()
            ),
            eventPublisher,
            projectService,
            mapper
        );
        commentService = new CommentService(commentRepository, bugService, mapper);
        dashboardService = new DashboardService(projectRepository, bugRepository, historyRepository, bugService);
    }

    @Test
    void loginRejectsBadPasswordAndInactiveAccount() {
        User user = new User();
        user.setId(1L);
        user.setEmail("dev@devsandbugs.local");
        user.setPasswordHash(passwordEncoder.encode("Secret@123"));
        user.setRole(Role.MEMBER);
        user.setActive(true);

        when(userRepository.findByEmailIgnoreCase("dev@devsandbugs.local")).thenReturn(Optional.of(user));

        assertThrows(BadCredentialsException.class, () ->
            authService.login(new LoginRequest("dev@devsandbugs.local", "WrongPass"))
        );

        user.setActive(false);
        assertThrows(ForbiddenActionException.class, () ->
            authService.login(new LoginRequest("dev@devsandbugs.local", "Secret@123"))
        );
    }

    @Test
    void assignBugRejectsNonMember() {
        User manager = makeUser(2L, "Manager", Role.MANAGER, true);
        User outsider = makeUser(6L, "Outsider", Role.MEMBER, true);
        Project project = makeProject(1L, "Core", true);

        Bug bug = new Bug();
        bug.setId(10L);
        bug.setProject(project);
        bug.setStatus(BugStatus.OPEN);

        when(bugRepository.findById(10L)).thenReturn(Optional.of(bug));
        when(memberRepository.existsByProjectIdAndUserId(1L, 2L)).thenReturn(true);
        when(userRepository.findById(6L)).thenReturn(Optional.of(outsider));
        when(memberRepository.existsByProjectIdAndUserId(1L, 6L)).thenReturn(false);

        assertThrows(BadRequestException.class, () -> bugService.assignBug(manager, 10L, 6L));
        verify(bugRepository, never()).save(any());
    }

    @Test
    void createBugRejectsInactiveProject() {
        User member = makeUser(4L, "Member", Role.MEMBER, true);
        Project inactive = makeProject(3L, "Archived", false);

        when(projectRepository.findById(3L)).thenReturn(Optional.of(inactive));

        assertThrows(BadRequestException.class, () ->
            bugService.createBug(member, new CreateBugRequest("Crash", "Details", 3L, BugSeverity.HIGH, BugPriority.HIGH))
        );
    }

    @Test
    void priorityStrategiesRecommendExpectedValues() {
        var keywordRec = bugService.recommendPriority(
            new PriorityRecommendationRequest(BugSeverity.LOW, "Production payment 500 error", "Fails", "KEYWORD_URGENCY")
        );
        assertEquals(BugPriority.URGENT, keywordRec.recommendedPriority());

        var baselineRec = bugService.recommendPriority(
            new PriorityRecommendationRequest(BugSeverity.MEDIUM, "Production payment 500 error", "Fails", "SEVERITY_BASELINE")
        );
        assertEquals(BugPriority.MEDIUM, baselineRec.recommendedPriority());
    }

    @Test
    void onlyCommentAuthorOrAdminCanDeleteComment() {
        User author = makeUser(4L, "Author", Role.MEMBER, true);
        User other = makeUser(5L, "Other", Role.MEMBER, true);

        Comment comment = new Comment();
        comment.setId(99L);
        comment.setUser(author);

        when(commentRepository.findById(99L)).thenReturn(Optional.of(comment));

        assertThrows(ForbiddenActionException.class, () -> commentService.deleteComment(other, 99L));
        verify(commentRepository, never()).delete(any());

        assertDoesNotThrow(() -> commentService.deleteComment(author, 99L));
        verify(commentRepository).delete(comment);
    }

    @Test
    void dashboardSummaryCalculatesCountsFromDatabaseRecords() {
        User admin = makeUser(1L, "Admin", Role.ADMIN, true);
        Project p1 = makeProject(1L, "Billing", true);

        Bug b1 = new Bug();
        b1.setId(1L);
        b1.setTitle("Bug 1");
        b1.setDescription("Desc");
        b1.setProject(p1);
        b1.setReportedBy(admin);
        b1.setAssignedTo(admin);
        b1.setSeverity(BugSeverity.CRITICAL);
        b1.setPriority(BugPriority.URGENT);
        b1.setStatus(BugStatus.IN_PROGRESS);
        b1.setCreatedAt(Instant.now());
        b1.setUpdatedAt(Instant.now());

        when(projectRepository.findAll()).thenReturn(List.of(p1));
        when(bugRepository.findAll()).thenReturn(List.of(b1));
        when(bugRepository.findByProjectId(1L)).thenReturn(List.of(b1));
        when(historyRepository.findTop8ByOrderByChangedAtDesc()).thenReturn(List.of());

        DashboardSummaryDto summary = dashboardService.getSummary(admin);
        assertEquals(1, summary.totalProjects());
        assertEquals(1, summary.totalBugs());
        assertEquals(1, summary.criticalAndHighBugs());
        assertEquals(1, summary.assignedToMeCount());
        assertEquals(0, summary.unassignedBugsCount());
    }

    private User makeUser(Long id, String name, Role role, boolean active) {
        User u = new User();
        u.setId(id);
        u.setName(name);
        u.setEmail(name.toLowerCase() + "@test.local");
        u.setRole(role);
        u.setActive(active);
        return u;
    }

    private Project makeProject(Long id, String name, boolean active) {
        Project p = new Project();
        p.setId(id);
        p.setName(name);
        p.setActive(active);
        return p;
    }
}
