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

@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DevDataSeeder implements CommandLineRunner {

    private final UserRepository userRepo;
    private final ProjectRepository projectRepo;
    private final ProjectMemberRepository memberRepo;
    private final BugRepository bugRepo;
    private final CommentRepository commentRepo;
    private final BugHistoryRepository historyRepo;
    private final PasswordEncoder passwordEncoder;

    public DevDataSeeder(
        UserRepository userRepo,
        ProjectRepository projectRepo,
        ProjectMemberRepository memberRepo,
        BugRepository bugRepo,
        CommentRepository commentRepo,
        BugHistoryRepository historyRepo,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepo = userRepo;
        this.projectRepo = projectRepo;
        this.memberRepo = memberRepo;
        this.bugRepo = bugRepo;
        this.commentRepo = commentRepo;
        this.historyRepo = historyRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepo.count() > 0) {
            return;
        }

        User admin = saveUser("Elena Vance", "admin@devsandbugs.local", "Admin@123", Role.ADMIN, true);
        User marcus = saveUser("Marcus Chen", "marcus.manager@devsandbugs.local", "Manager@123", Role.MANAGER, true);
        User sophia = saveUser("Sophia Patel", "sophia.manager@devsandbugs.local", "Manager@123", Role.MANAGER, true);
        User liam = saveUser("Liam Carter", "liam.dev@devsandbugs.local", "Member@123", Role.MEMBER, true);
        User amara = saveUser("Amara Okafor", "amara.qa@devsandbugs.local", "Member@123", Role.MEMBER, true);
        User noah = saveUser("Noah Lindqvist", "noah.dev@devsandbugs.local", "Member@123", Role.MEMBER, true);
        saveUser("Jordan Brooks", "jordan.inactive@devsandbugs.local", "Member@123", Role.MEMBER, false);

        Project p1 = saveProject("Checkout & Billing Core", "Payment gateway orchestration, tax ledger calculation, and invoice webhook reliability.", admin);
        Project p2 = saveProject("Identity & Access Gateway", "OAuth2 token exchange, session rotation, and role-based permission enforcement.", admin);
        Project p3 = saveProject("Analytics Ingestion Pipeline", "Event batching workers, CSV export service, and real-time reporting aggregates.", admin);

        List.of(marcus, liam, amara).forEach(u -> addMember(p1, u));
        List.of(sophia, amara, noah).forEach(u -> addMember(p2, u));
        List.of(marcus, sophia, liam, noah).forEach(u -> addMember(p3, u));

        Bug b1 = saveBug("Double charge occurs when retry webhook fires within 500ms", "Idempotency key check races against database commit during concurrent Stripe webhook delivery.", p1, amara, liam, BugSeverity.CRITICAL, BugPriority.URGENT, BugStatus.IN_PROGRESS);
        saveBug("VAT rounding discrepancy on multi-currency EUR invoices", "Line item rounding differs by 0.01 EUR from total invoice summary when discount coupon is applied.", p1, amara, liam, BugSeverity.HIGH, BugPriority.HIGH, BugStatus.ASSIGNED);
        saveBug("PDF receipt generator omits billing postal code for UK accounts", "Template renderer expects zipCode field instead of postalCode on UK address records.", p1, liam, null, BugSeverity.MEDIUM, BugPriority.MEDIUM, BugStatus.OPEN);
        saveBug("Expired credit card banner stays visible after card replacement", "Account billing banner caches card status until manual browser refresh.", p1, amara, liam, BugSeverity.LOW, BugPriority.LOW, BugStatus.FIXED);
        Bug b5 = saveBug("Refund API returns 500 on zero-decimal currencies like JPY", "Division by 100 converts JPY amounts into fractional values rejected by payment processor.", p1, amara, liam, BugSeverity.CRITICAL, BugPriority.URGENT, BugStatus.REOPENED);
        saveBug("JWT refresh fails silently when clock skew exceeds 30 seconds", "Token verification rejects valid refresh tokens without returning structured error payload.", p2, amara, noah, BugSeverity.HIGH, BugPriority.URGENT, BugStatus.IN_PROGRESS);
        Bug b7 = saveBug("Password reset link remains valid after password change", "Single-use reset token is not invalidated once user updates credentials via profile.", p2, amara, noah, BugSeverity.CRITICAL, BugPriority.URGENT, BugStatus.FIXED);
        saveBug("Role filter dropdown clips options on 390px mobile viewport", "Overflow hidden on parent container cuts off role selection list in member invitation dialog.", p2, noah, amara, BugSeverity.LOW, BugPriority.LOW, BugStatus.CLOSED);
        saveBug("Deactivated user still receives session heartbeat 200 OK", "Auth filter checks JWT signature only and skips database active flag validation.", p2, amara, null, BugSeverity.CRITICAL, BugPriority.URGENT, BugStatus.OPEN);
        saveBug("Audit log export truncates user agent strings over 128 chars", "CSV serializer slices column width prematurely during batch export.", p2, noah, noah, BugSeverity.MEDIUM, BugPriority.MEDIUM, BugStatus.ASSIGNED);
        saveBug("Daily rollup job skips timezone offsets west of UTC", "Aggregation query uses server local midnight instead of UTC boundary window.", p3, liam, noah, BugSeverity.HIGH, BugPriority.HIGH, BugStatus.IN_PROGRESS);
        saveBug("CSV export downloads empty file when filter matches zero events", "Stream closes before writing header row if result cursor is empty.", p3, noah, liam, BugSeverity.MEDIUM, BugPriority.MEDIUM, BugStatus.CLOSED);
        saveBug("Deadlock on concurrent batch upsert into metrics_hourly", "Workers acquire row locks in unsorted metric_key order during peak ingestion.", p3, liam, null, BugSeverity.HIGH, BugPriority.HIGH, BugStatus.OPEN);
        saveBug("Tooltip date format shows MM/DD instead of ISO-8601 in chart", "Chart axis uses locale date string inconsistent with table timestamps.", p3, noah, liam, BugSeverity.LOW, BugPriority.LOW, BugStatus.ASSIGNED);

        saveComment(b1, marcus, "Prioritizing for the hotfix release. Please verify database transaction isolation level.");
        saveComment(b1, liam, "Reproduced locally with concurrent curl requests. Adding pessimistic lock on idempotency_key.");
        saveComment(b5, amara, "Reopened after QA test on staging failed for JPY 1500 refund payload.");
        saveComment(b7, noah, "Token version incremented on password reset; awaiting manager verification to close.");

        saveHistory(b1, marcus, "assigned_to", "Unassigned", liam.getName());
        saveHistory(b1, marcus, "status", "OPEN", "ASSIGNED");
        saveHistory(b1, liam, "status", "ASSIGNED", "IN_PROGRESS");
        saveHistory(b5, liam, "status", "IN_PROGRESS", "FIXED");
        saveHistory(b5, marcus, "status", "FIXED", "REOPENED");
        saveHistory(b7, noah, "status", "IN_PROGRESS", "FIXED");
    }

    private User saveUser(String name, String email, String rawPass, Role role, boolean active) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPass));
        u.setRole(role);
        u.setActive(active);
        return userRepo.save(u);
    }

    private Project saveProject(String name, String desc, User creator) {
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

    private Bug saveBug(String title, String desc, Project p, User reporter, User assignee,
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

    private void saveComment(Bug bug, User author, String content) {
        Comment c = new Comment();
        c.setBug(bug);
        c.setUser(author);
        c.setContent(content);
        commentRepo.save(c);
    }

    private void saveHistory(Bug bug, User actor, String field, String oldVal, String newVal) {
        BugHistory h = new BugHistory();
        h.setBug(bug);
        h.setChangedBy(actor);
        h.setFieldName(field);
        h.setOldValue(oldVal);
        h.setNewValue(newVal);
        historyRepo.save(h);
    }
}
