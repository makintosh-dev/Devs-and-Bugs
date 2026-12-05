package com.devsandbugs.config;

import com.devsandbugs.entity.*;
import com.devsandbugs.enums.*;
import com.devsandbugs.repository.*;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Development-only database seeder matching blueprint sample data requirements:
 * 1 Admin, 2 Managers, 3 Members (+1 inactive), 3 Projects, and 12+ Bugs.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepo;
    private final ProjectRepository projectRepo;
    private final ProjectMemberRepository memberRepo;
    private final BugRepository bugRepo;
    private final CommentRepository commentRepo;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
        UserRepository userRepo,
        ProjectRepository projectRepo,
        ProjectMemberRepository memberRepo,
        BugRepository bugRepo,
        CommentRepository commentRepo,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepo = userRepo;
        this.projectRepo = projectRepo;
        this.memberRepo = memberRepo;
        this.bugRepo = bugRepo;
        this.commentRepo = commentRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepo.count() > 0) {
            return;
        }

        User admin = createUser("Elena Vance", "admin@devsandbugs.local", "Admin@123", Role.ADMIN, true);
        User marcus = createUser("Marcus Chen", "marcus.manager@devsandbugs.local", "Manager@123", Role.MANAGER, true);
        User sophia = createUser("Sophia Patel", "sophia.manager@devsandbugs.local", "Manager@123", Role.MANAGER, true);
        User liam = createUser("Liam Carter", "liam.dev@devsandbugs.local", "Member@123", Role.MEMBER, true);
        User amara = createUser("Amara Okafor", "amara.qa@devsandbugs.local", "Member@123", Role.MEMBER, true);
        User noah = createUser("Noah Lindqvist", "noah.dev@devsandbugs.local", "Member@123", Role.MEMBER, true);
        createUser("Jordan Brooks", "jordan.inactive@devsandbugs.local", "Member@123", Role.MEMBER, false);

        Project p1 = createProject("Checkout & Billing Core", "Payment gateway orchestration and invoice webhook reliability.", admin);
        Project p2 = createProject("Identity & Access Gateway", "OAuth2 token exchange and role-based permission enforcement.", admin);
        Project p3 = createProject("Analytics Ingestion Pipeline", "Event batching workers and CSV export service.", admin);

        List.of(marcus, liam, amara).forEach(u -> addMember(p1, u));
        List.of(sophia, amara, noah).forEach(u -> addMember(p2, u));
        List.of(marcus, sophia, liam, noah).forEach(u -> addMember(p3, u));

        Bug b1 = createBug("Double charge on concurrent webhook retry", "Idempotency check races under concurrent delivery.", p1, amara, liam, BugSeverity.CRITICAL, BugPriority.URGENT, BugStatus.IN_PROGRESS);
        createBug("VAT rounding discrepancy on EUR invoices", "Line item rounding differs by 0.01 EUR.", p1, amara, liam, BugSeverity.HIGH, BugPriority.HIGH, BugStatus.ASSIGNED);
        createBug("PDF receipt omits UK billing postal code", "Renderer expects zipCode instead of postalCode.", p1, liam, null, BugSeverity.MEDIUM, BugPriority.MEDIUM, BugStatus.OPEN);
        createBug("Expired card banner remains cached after update", "Billing banner requires manual refresh.", p1, amara, liam, BugSeverity.LOW, BugPriority.LOW, BugStatus.FIXED);
        createBug("Refund API returns 500 on zero-decimal JPY", "Division by 100 produces fractional JPY.", p1, amara, liam, BugSeverity.CRITICAL, BugPriority.URGENT, BugStatus.REOPENED);
        createBug("JWT refresh fails on 30s clock skew", "Verification omits structured error code.", p2, amara, noah, BugSeverity.HIGH, BugPriority.URGENT, BugStatus.IN_PROGRESS);
        createBug("Password reset link stays valid after change", "Token version not incremented on reset.", p2, amara, noah, BugSeverity.CRITICAL, BugPriority.URGENT, BugStatus.FIXED);
        createBug("Role filter dropdown clips on 390px mobile", "Parent overflow hidden clips menu.", p2, noah, amara, BugSeverity.LOW, BugPriority.LOW, BugStatus.CLOSED);
        createBug("Deactivated user session heartbeat returns 200", "Filter skips active flag check.", p2, amara, null, BugSeverity.CRITICAL, BugPriority.URGENT, BugStatus.OPEN);
        createBug("Audit export truncates user-agent strings", "CSV writer slices column width prematurely.", p2, noah, noah, BugSeverity.MEDIUM, BugPriority.MEDIUM, BugStatus.ASSIGNED);
        createBug("Daily rollup skips negative UTC offsets", "Query uses server midnight instead of UTC.", p3, liam, noah, BugSeverity.HIGH, BugPriority.HIGH, BugStatus.IN_PROGRESS);
        createBug("CSV export produces empty file on zero rows", "Stream closes before writing header row.", p3, noah, liam, BugSeverity.MEDIUM, BugPriority.MEDIUM, BugStatus.CLOSED);

        Comment c1 = new Comment();
        c1.setBug(b1);
        c1.setUser(marcus);
        c1.setContent("Prioritizing for hotfix release. Verify transaction isolation.");
        commentRepo.save(c1);
    }

    private User createUser(String name, String email, String rawPass, Role role, boolean active) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPass));
        u.setRole(role);
        u.setActive(active);
        return userRepo.save(u);
    }

    private Project createProject(String name, String desc, User creator) {
        Project p = new Project();
        p.setName(name);
        p.setDescription(desc);
        p.setCreatedBy(creator);
        p.setActive(true);
        return projectRepo.save(p);
    }

    private void addMember(Project project, User user) {
        ProjectMember pm = new ProjectMember();
        pm.setProject(project);
        pm.setUser(user);
        memberRepo.save(pm);
    }

    private Bug createBug(String title, String desc, Project p, User reporter, User assignee,
                          BugSeverity sev, BugPriority prio, BugStatus status) {
        Bug b = new Bug();
        b.setTitle(title);
        b.setDescription(desc);
        b.setProject(p);
        b.setReportedBy(reporter);
        b.setAssignedTo(assignee);
        b.setSeverity(sev);
        b.setPriority(prio);
        b.setStatus(status);
        return bugRepo.save(b);
    }
}
