package com.devsandbugs.service;

import com.devsandbugs.dto.ApiDtos.*;
import com.devsandbugs.entity.*;
import com.devsandbugs.enums.*;
import com.devsandbugs.event.BugChangedEvent;
import com.devsandbugs.exception.*;
import com.devsandbugs.mapper.DtoMapper;
import com.devsandbugs.pattern.state.BugStateRegistry;
import com.devsandbugs.pattern.state.BugWorkflowState;
import com.devsandbugs.pattern.strategy.PriorityRecommendationStrategy;
import com.devsandbugs.repository.*;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BugService {

    private final BugRepository bugRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final BugHistoryRepository historyRepository;
    private final BugStateRegistry stateRegistry;
    private final Map<String, PriorityRecommendationStrategy> strategies;
    private final ApplicationEventPublisher eventPublisher;
    private final ProjectService projectService;
    private final DtoMapper mapper;

    public BugService(
        BugRepository bugRepository,
        ProjectRepository projectRepository,
        ProjectMemberRepository memberRepository,
        UserRepository userRepository,
        BugHistoryRepository historyRepository,
        BugStateRegistry stateRegistry,
        Map<String, PriorityRecommendationStrategy> strategies,
        ApplicationEventPublisher eventPublisher,
        ProjectService projectService,
        DtoMapper mapper
    ) {
        this.bugRepository = bugRepository;
        this.projectRepository = projectRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.historyRepository = historyRepository;
        this.stateRegistry = stateRegistry;
        this.strategies = strategies;
        this.eventPublisher = eventPublisher;
        this.projectService = projectService;
        this.mapper = mapper;
    }

    public PriorityRecommendationDto recommendPriority(PriorityRecommendationRequest req) {
        String key = req.strategy() != null && strategies.containsKey(req.strategy())
            ? req.strategy()
            : "KEYWORD_URGENCY";
        return strategies.get(key).recommend(req.severity(), req.title(), req.description());
    }

    @Transactional(readOnly = true)
    public PageResponse<BugDto> listBugs(
        User actor, Long projectId, BugStatus status, BugSeverity severity,
        BugPriority priority, String search, String sortBy, String sortDir, int page, int size
    ) {
        if (projectId != null && !projectService.canAccessProject(projectId, actor)) {
            throw new ForbiddenBusinessException("You do not have access to this project.");
        }

        List<Long> accessibleProjectIds = actor.getRole() == Role.ADMIN
            ? null
            : projectRepository.findAccessibleByUserId(actor.getId()).stream().map(Project::getId).toList();

        if (accessibleProjectIds != null && accessibleProjectIds.isEmpty()) {
            return new PageResponse<>(List.of(), page, size, 0, 1);
        }

        Specification<Bug> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (accessibleProjectIds != null) {
                preds.add(root.get("project").get("id").in(accessibleProjectIds));
            }
            if (projectId != null) {
                preds.add(cb.equal(root.get("project").get("id"), projectId));
            }
            if (status != null) {
                preds.add(cb.equal(root.get("status"), status));
            }
            if (severity != null) {
                preds.add(cb.equal(root.get("severity"), severity));
            }
            if (priority != null) {
                preds.add(cb.equal(root.get("priority"), priority));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                preds.add(cb.or(
                    cb.like(cb.lower(root.get("title")), pattern),
                    cb.like(cb.lower(root.get("description")), pattern)
                ));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };

        Sort.Direction dir = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        String sortField = switch (sortBy == null ? "updatedAt" : sortBy) {
            case "id", "createdAt", "priority", "severity", "status" -> sortBy;
            default -> "updatedAt";
        };
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)), Sort.by(dir, sortField));
        Page<Bug> result = bugRepository.findAll(spec, pageable);
        List<BugDto> dtos = result.getContent().stream().map(b -> toDto(b, actor)).toList();

        return new PageResponse<>(dtos, result.getNumber(), result.getSize(), result.getTotalElements(), Math.max(1, result.getTotalPages()));
    }

    @Transactional(readOnly = true)
    public List<BugDto> listMyAssigned(User actor, BugStatus status) {
        List<Bug> list = status == null
            ? bugRepository.findByAssignedToIdOrderByUpdatedAtDesc(actor.getId())
            : bugRepository.findByAssignedToIdAndStatusOrderByUpdatedAtDesc(actor.getId(), status);
        return list.stream().map(b -> toDto(b, actor)).toList();
    }

    @Transactional(readOnly = true)
    public BugDto getBug(User actor, Long id) {
        Bug bug = findAccessibleBug(actor, id);
        return toDto(bug, actor);
    }

    @Transactional
    public BugDto createBug(User actor, CreateBugRequest req) {
        Project project = projectRepository.findById(req.projectId())
            .orElseThrow(() -> new ResourceNotFoundException("Project #" + req.projectId() + " not found"));
        if (!project.isActive()) {
            throw new BadRequestBusinessException("Cannot report bugs to a deactivated project.");
        }
        if (!projectService.canAccessProject(project.getId(), actor)) {
            throw new ForbiddenBusinessException("You must be a project member to report bugs.");
        }

        Bug bug = new Bug();
        bug.setTitle(req.title().trim());
        bug.setDescription(req.description().trim());
        bug.setProject(project);
        bug.setReportedBy(actor);
        bug.setSeverity(req.severity());
        bug.setPriority(req.priority());
        bug.setStatus(BugStatus.OPEN);

        return toDto(bugRepository.save(bug), actor);
    }

    @Transactional
    public BugDto updateBug(User actor, Long id, UpdateBugRequest req) {
        Bug bug = findAccessibleBug(actor, id);
        boolean authorized = actor.getRole() == Role.ADMIN
            || actor.getRole() == Role.MANAGER
            || bug.getReportedBy().getId().equals(actor.getId());
        if (!authorized) {
            throw new ForbiddenBusinessException("Not authorized to edit this bug.");
        }

        if (req.title() != null && !req.title().isBlank()) {
            bug.setTitle(req.title().trim());
        }
        if (req.description() != null && !req.description().isBlank()) {
            bug.setDescription(req.description().trim());
        }
        if (req.severity() != null && req.severity() != bug.getSeverity()) {
            String oldVal = bug.getSeverity().name();
            bug.setSeverity(req.severity());
            eventPublisher.publishEvent(new BugChangedEvent(bug, actor, "severity", oldVal, req.severity().name()));
        }
        if (req.priority() != null && req.priority() != bug.getPriority()) {
            String oldVal = bug.getPriority().name();
            bug.setPriority(req.priority());
            eventPublisher.publishEvent(new BugChangedEvent(bug, actor, "priority", oldVal, req.priority().name()));
        }
        return toDto(bugRepository.save(bug), actor);
    }

    @Transactional
    public BugDto assignBug(User actor, Long bugId, Long assigneeId) {
        Bug bug = bugRepository.findById(bugId)
            .orElseThrow(() -> new ResourceNotFoundException("Bug #" + bugId + " not found"));

        boolean canAssign = actor.getRole() == Role.ADMIN
            || (actor.getRole() == Role.MANAGER && memberRepository.existsByProjectIdAndUserId(bug.getProject().getId(), actor.getId()));
        if (!canAssign) {
            throw new ForbiddenBusinessException("Only authorized project managers or admins can assign bugs.");
        }
        if (bug.getStatus() == BugStatus.CLOSED) {
            throw new BadRequestBusinessException("Cannot assign a CLOSED bug.");
        }

        User assignee = userRepository.findById(assigneeId)
            .orElseThrow(() -> new ResourceNotFoundException("User #" + assigneeId + " not found"));
        if (!assignee.isActive()) {
            throw new BadRequestBusinessException("Assignee must be an active user.");
        }
        if (!memberRepository.existsByProjectIdAndUserId(bug.getProject().getId(), assigneeId)) {
            throw new BadRequestBusinessException("Assignee is not a member of project #" + bug.getProject().getId());
        }

        String oldAssignee = bug.getAssignedTo() != null ? bug.getAssignedTo().getName() : "Unassigned";
        bug.setAssignedTo(assignee);
        eventPublisher.publishEvent(new BugChangedEvent(bug, actor, "assigned_to", oldAssignee, assignee.getName()));

        if (bug.getStatus() == BugStatus.OPEN) {
            stateRegistry.getState(BugStatus.OPEN).validateTransition(BugStatus.ASSIGNED, actor.getRole(), false, true);
            bug.setStatus(BugStatus.ASSIGNED);
            eventPublisher.publishEvent(new BugChangedEvent(bug, actor, "status", BugStatus.OPEN.name(), BugStatus.ASSIGNED.name()));
        }

        return toDto(bugRepository.save(bug), actor);
    }

    @Transactional
    public BugDto changeStatus(User actor, Long bugId, BugStatus targetStatus) {
        Bug bug = findAccessibleBug(actor, bugId);
        boolean isAssignee = bug.getAssignedTo() != null && bug.getAssignedTo().getId().equals(actor.getId());
        BugWorkflowState currentState = stateRegistry.getState(bug.getStatus());
        currentState.validateTransition(targetStatus, actor.getRole(), isAssignee, bug.getAssignedTo() != null);

        String oldStatus = bug.getStatus().name();
        bug.setStatus(targetStatus);
        Bug saved = bugRepository.save(bug);
        eventPublisher.publishEvent(new BugChangedEvent(saved, actor, "status", oldStatus, targetStatus.name()));
        return toDto(saved, actor);
    }

    @Transactional(readOnly = true)
    public List<BugHistoryDto> getHistory(User actor, Long bugId) {
        findAccessibleBug(actor, bugId);
        return historyRepository.findByBugIdOrderByChangedAtDesc(bugId).stream()
            .map(mapper::toHistoryDto)
            .toList();
    }

    public Bug findAccessibleBug(User actor, Long bugId) {
        Bug bug = bugRepository.findById(bugId)
            .orElseThrow(() -> new ResourceNotFoundException("Bug #" + bugId + " not found"));
        if (!projectService.canAccessProject(bug.getProject().getId(), actor)) {
            throw new ForbiddenBusinessException("You do not have access to this bug.");
        }
        return bug;
    }

    public BugDto toDto(Bug bug, User actor) {
        boolean isAssignee = bug.getAssignedTo() != null && bug.getAssignedTo().getId().equals(actor.getId());
        List<BugStatus> next = stateRegistry.getState(bug.getStatus())
            .getPermittedNextStatusesForActor(actor.getRole(), isAssignee, bug.getAssignedTo() != null);
        return mapper.toBugDto(bug, next);
    }
}
