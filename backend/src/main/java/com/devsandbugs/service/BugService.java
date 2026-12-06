package com.devsandbugs.service;

import com.devsandbugs.dto.BugDtos.*;
import com.devsandbugs.dto.PageResponse;
import com.devsandbugs.entity.Bug;
import com.devsandbugs.entity.Project;
import com.devsandbugs.entity.User;
import com.devsandbugs.enums.BugPriority;
import com.devsandbugs.enums.BugSeverity;
import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.enums.Role;
import com.devsandbugs.event.BugChangeEvent;
import com.devsandbugs.exception.BadRequestException;
import com.devsandbugs.exception.ForbiddenActionException;
import com.devsandbugs.exception.ResourceNotFoundException;
import com.devsandbugs.mapper.EntityMapper;
import com.devsandbugs.pattern.state.BugState;
import com.devsandbugs.pattern.state.BugStateMachine;
import com.devsandbugs.pattern.strategy.PriorityStrategy;
import com.devsandbugs.repository.*;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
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
    private final BugStateMachine stateMachine;
    private final Map<String, PriorityStrategy> strategies;
    private final ApplicationEventPublisher eventPublisher;
    private final ProjectService projectService;
    private final EntityMapper mapper;

    public BugService(
        BugRepository bugRepository,
        ProjectRepository projectRepository,
        ProjectMemberRepository memberRepository,
        UserRepository userRepository,
        BugHistoryRepository historyRepository,
        BugStateMachine stateMachine,
        Map<String, PriorityStrategy> strategies,
        ApplicationEventPublisher eventPublisher,
        ProjectService projectService,
        EntityMapper mapper
    ) {
        this.bugRepository = bugRepository;
        this.projectRepository = projectRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.historyRepository = historyRepository;
        this.stateMachine = stateMachine;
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
    public PageResponse<BugDto> listProjectBugs(
        User actor,
        Long projectId,
        BugStatus status,
        BugSeverity severity,
        BugPriority priority,
        Long assignedToId,
        String search,
        String sortBy,
        String sortDir,
        int page,
        int size
    ) {
        if (!projectRepository.existsById(projectId)) {
            throw new ResourceNotFoundException("Project #" + projectId + " not found.");
        }
        return listBugs(actor, projectId, status, severity, priority, assignedToId, search, sortBy, sortDir, page, size);
    }

    @Transactional(readOnly = true)
    public PageResponse<BugDto> listBugs(
        User actor,
        Long projectId,
        BugStatus status,
        BugSeverity severity,
        BugPriority priority,
        Long assignedToId,
        String search,
        String sortBy,
        String sortDir,
        int page,
        int size
    ) {
        if (projectId != null && !projectService.canAccessProject(projectId, actor)) {
            throw new ForbiddenActionException("You do not have access to this project.");
        }

        List<Long> accessibleProjectIds = actor.getRole() == Role.ADMIN
            ? null
            : projectRepository.findAccessibleByUserId(actor.getId()).stream().map(Project::getId).toList();

        if (accessibleProjectIds != null && accessibleProjectIds.isEmpty()) {
            return new PageResponse<>(List.of(), page, size, 0, 1);
        }

        Long searchedBugId = parseBugIdSearch(search);

        Specification<Bug> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (accessibleProjectIds != null) {
                predicates.add(root.get("project").get("id").in(accessibleProjectIds));
            }
            if (projectId != null) {
                predicates.add(cb.equal(root.get("project").get("id"), projectId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (severity != null) {
                predicates.add(cb.equal(root.get("severity"), severity));
            }
            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
            }
            if (assignedToId != null) {
                predicates.add(cb.equal(root.get("assignedTo").get("id"), assignedToId));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                List<Predicate> searchOr = new ArrayList<>();
                searchOr.add(cb.like(cb.lower(root.get("title")), pattern));
                searchOr.add(cb.like(cb.lower(root.get("description")), pattern));
                if (searchedBugId != null) {
                    searchOr.add(cb.equal(root.get("id"), searchedBugId));
                }
                predicates.add(cb.or(searchOr.toArray(new Predicate[0])));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        String sortField = switch (sortBy == null ? "updatedAt" : sortBy) {
            case "id", "createdAt", "priority", "severity", "status" -> sortBy;
            default -> "updatedAt";
        };
        Pageable pageable = PageRequest.of(
            Math.max(0, page),
            Math.min(100, Math.max(1, size)),
            Sort.by(direction, sortField)
        );

        Page<Bug> result = bugRepository.findAll(spec, pageable);
        List<BugDto> dtos = result.getContent().stream().map(b -> toDto(b, actor)).toList();

        return new PageResponse<>(
            dtos,
            result.getNumber(),
            result.getSize(),
            result.getTotalElements(),
            Math.max(1, result.getTotalPages())
        );
    }

    @Transactional(readOnly = true)
    public List<BugDto> listMyAssigned(User actor, BugStatus status) {
        List<Bug> bugs = status == null
            ? bugRepository.findByAssignedToIdOrderByUpdatedAtDesc(actor.getId())
            : bugRepository.findByAssignedToIdAndStatusOrderByUpdatedAtDesc(actor.getId(), status);
        return bugs.stream().map(b -> toDto(b, actor)).toList();
    }

    @Transactional(readOnly = true)
    public BugDto getBug(User actor, Long id) {
        Bug bug = findAccessibleBug(actor, id);
        return toDto(bug, actor);
    }

    @Transactional
    public BugDto createBug(User actor, CreateBugRequest req) {
        Project project = projectRepository.findById(req.projectId())
            .orElseThrow(() -> new ResourceNotFoundException("Project #" + req.projectId() + " not found."));
        if (!project.isActive()) {
            throw new BadRequestException("Cannot report bugs to a deactivated project.");
        }
        if (!projectService.canAccessProject(project.getId(), actor)) {
            throw new ForbiddenActionException("You must be a member of the project to report bugs.");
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
        boolean canEdit = actor.getRole() == Role.ADMIN
            || actor.getRole() == Role.MANAGER
            || bug.getReportedBy().getId().equals(actor.getId());
        if (!canEdit) {
            throw new ForbiddenActionException("Only the reporter, project manager, or admin can edit this bug.");
        }

        if (req.title() != null) {
            String trimmed = req.title().trim();
            if (trimmed.isEmpty()) {
                throw new BadRequestException("Bug title cannot be empty.");
            }
            bug.setTitle(trimmed);
        }
        if (req.description() != null) {
            String trimmed = req.description().trim();
            if (trimmed.isEmpty()) {
                throw new BadRequestException("Bug description cannot be empty.");
            }
            bug.setDescription(trimmed);
        }
        if (req.severity() != null && req.severity() != bug.getSeverity()) {
            String oldVal = bug.getSeverity().name();
            bug.setSeverity(req.severity());
            eventPublisher.publishEvent(new BugChangeEvent(bug, actor, "severity", oldVal, req.severity().name()));
        }
        if (req.priority() != null && req.priority() != bug.getPriority()) {
            String oldVal = bug.getPriority().name();
            bug.setPriority(req.priority());
            eventPublisher.publishEvent(new BugChangeEvent(bug, actor, "priority", oldVal, req.priority().name()));
        }

        return toDto(bugRepository.save(bug), actor);
    }

    @Transactional
    public BugDto assignBug(User actor, Long bugId, Long assigneeId) {
        Bug bug = bugRepository.findById(bugId)
            .orElseThrow(() -> new ResourceNotFoundException("Bug #" + bugId + " not found."));

        boolean canAssign = actor.getRole() == Role.ADMIN
            || (actor.getRole() == Role.MANAGER && memberRepository.existsByProjectIdAndUserId(bug.getProject().getId(), actor.getId()));
        if (!canAssign) {
            throw new ForbiddenActionException("Only authorized project managers or admins can assign bugs.");
        }
        if (bug.getStatus() == BugStatus.CLOSED) {
            throw new BadRequestException("Cannot assign a CLOSED bug. Reopen it first.");
        }

        User assignee = userRepository.findById(assigneeId)
            .orElseThrow(() -> new ResourceNotFoundException("User #" + assigneeId + " not found."));
        if (!assignee.isActive()) {
            throw new BadRequestException("Assignee must be an active user.");
        }
        if (!memberRepository.existsByProjectIdAndUserId(bug.getProject().getId(), assigneeId)) {
            throw new BadRequestException("Assignee is not a member of project #" + bug.getProject().getId() + ".");
        }

        User previous = bug.getAssignedTo();
        if (previous == null || !previous.getId().equals(assignee.getId())) {
            String oldName = previous != null ? previous.getName() : "Unassigned";
            bug.setAssignedTo(assignee);
            eventPublisher.publishEvent(new BugChangeEvent(bug, actor, "assigned_to", oldName, assignee.getName()));
        }

        if (bug.getStatus() == BugStatus.OPEN) {
            stateMachine.getState(BugStatus.OPEN).validateTransition(BugStatus.ASSIGNED, actor.getRole(), false, true);
            bug.setStatus(BugStatus.ASSIGNED);
            eventPublisher.publishEvent(new BugChangeEvent(bug, actor, "status", BugStatus.OPEN.name(), BugStatus.ASSIGNED.name()));
        }

        return toDto(bugRepository.save(bug), actor);
    }

    @Transactional
    public BugDto changeStatus(User actor, Long bugId, BugStatus targetStatus) {
        Bug bug = findAccessibleBug(actor, bugId);
        boolean isAssignee = bug.getAssignedTo() != null && bug.getAssignedTo().getId().equals(actor.getId());
        BugState currentState = stateMachine.getState(bug.getStatus());
        currentState.validateTransition(targetStatus, actor.getRole(), isAssignee, bug.getAssignedTo() != null);

        String oldStatus = bug.getStatus().name();
        bug.setStatus(targetStatus);
        Bug saved = bugRepository.save(bug);
        eventPublisher.publishEvent(new BugChangeEvent(saved, actor, "status", oldStatus, targetStatus.name()));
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
            .orElseThrow(() -> new ResourceNotFoundException("Bug #" + bugId + " not found."));
        if (!projectService.canAccessProject(bug.getProject().getId(), actor)) {
            throw new ForbiddenActionException("You do not have access to this bug.");
        }
        return bug;
    }

    public BugDto toDto(Bug bug, User actor) {
        boolean isAssignee = bug.getAssignedTo() != null && bug.getAssignedTo().getId().equals(actor.getId());
        List<BugStatus> next = stateMachine.getState(bug.getStatus())
            .getPermittedNextStatusesForActor(actor.getRole(), isAssignee, bug.getAssignedTo() != null);
        return mapper.toBugDto(bug, next);
    }

    private Long parseBugIdSearch(String search) {
        if (search == null || search.isBlank()) {
            return null;
        }
        String trimmed = search.trim().toUpperCase();
        if (trimmed.startsWith("BUG-")) {
            trimmed = trimmed.substring(4);
        }
        try {
            long parsed = Long.parseLong(trimmed);
            return parsed > 0 ? parsed : null;
        } catch (NumberFormatException ex) {
            return null;
        }
    }
}
