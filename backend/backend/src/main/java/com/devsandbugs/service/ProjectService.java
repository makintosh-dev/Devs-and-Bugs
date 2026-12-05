package com.devsandbugs.service;

import com.devsandbugs.dto.ApiDtos.*;
import com.devsandbugs.entity.*;
import com.devsandbugs.enums.*;
import com.devsandbugs.exception.*;
import com.devsandbugs.mapper.DtoMapper;
import com.devsandbugs.repository.*;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final BugRepository bugRepository;
    private final DtoMapper mapper;

    public ProjectService(ProjectRepository projectRepository, ProjectMemberRepository memberRepository,
                          UserRepository userRepository, BugRepository bugRepository, DtoMapper mapper) {
        this.projectRepository = projectRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.bugRepository = bugRepository;
        this.mapper = mapper;
    }

    public boolean canAccessProject(Long projectId, User actor) {
        return actor.getRole() == Role.ADMIN
            || memberRepository.existsByProjectIdAndUserId(projectId, actor.getId());
    }

    @Transactional(readOnly = true)
    public List<ProjectDto> listAccessibleProjects(User actor) {
        List<Project> projects = actor.getRole() == Role.ADMIN
            ? projectRepository.findAll()
            : projectRepository.findAccessibleByUserId(actor.getId());
        return projects.stream().map(this::toDtoWithMembers).toList();
    }

    @Transactional(readOnly = true)
    public ProjectDto getProjectDetails(User actor, Long id) {
        Project project = projectRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Project #" + id + " not found"));
        if (!canAccessProject(id, actor)) {
            throw new ForbiddenBusinessException("You do not have access to this project.");
        }
        return toDtoWithMembers(project);
    }

    @Transactional
    public ProjectDto createProject(User actor, ProjectRequest req) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenBusinessException("Only administrators can create projects.");
        }
        String name = req.name().trim();
        if (projectRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Project already exists: " + name);
        }
        Project p = new Project();
        p.setName(name);
        p.setDescription(req.description().trim());
        p.setCreatedBy(actor);
        p.setActive(true);
        return toDtoWithMembers(projectRepository.save(p));
    }

    @Transactional
    public ProjectDto updateProject(User actor, Long id, ProjectRequest req) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenBusinessException("Only administrators can update projects.");
        }
        Project p = projectRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Project #" + id + " not found"));
        if (req.name() != null && !req.name().isBlank()) {
            p.setName(req.name().trim());
        }
        if (req.description() != null && !req.description().isBlank()) {
            p.setDescription(req.description().trim());
        }
        if (req.active() != null) {
            p.setActive(req.active());
        }
        return toDtoWithMembers(projectRepository.save(p));
    }

    @Transactional
    public ProjectDto addMember(User actor, Long projectId, Long targetUserId) {
        Project p = projectRepository.findById(projectId)
            .orElseThrow(() -> new ResourceNotFoundException("Project #" + projectId + " not found"));
        boolean canManage = actor.getRole() == Role.ADMIN
            || (actor.getRole() == Role.MANAGER && memberRepository.existsByProjectIdAndUserId(projectId, actor.getId()));
        if (!canManage) {
            throw new ForbiddenBusinessException("Only admins or project managers can manage members.");
        }
        User target = userRepository.findById(targetUserId)
            .orElseThrow(() -> new ResourceNotFoundException("User #" + targetUserId + " not found"));
        if (!target.isActive()) {
            throw new BadRequestBusinessException("Cannot add a deactivated user to a project.");
        }
        if (memberRepository.existsByProjectIdAndUserId(projectId, targetUserId)) {
            throw new ConflictException("User is already a member of this project.");
        }
        ProjectMember pm = new ProjectMember();
        pm.setProject(p);
        pm.setUser(target);
        memberRepository.save(pm);
        return toDtoWithMembers(p);
    }

    @Transactional
    public void removeMember(User actor, Long projectId, Long targetUserId) {
        boolean canManage = actor.getRole() == Role.ADMIN
            || (actor.getRole() == Role.MANAGER && memberRepository.existsByProjectIdAndUserId(projectId, actor.getId()));
        if (!canManage) {
            throw new ForbiddenBusinessException("Only admins or project managers can manage members.");
        }
        ProjectMember pm = memberRepository.findByProjectIdAndUserId(projectId, targetUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Membership record not found."));
        memberRepository.delete(pm);
    }

    private ProjectDto toDtoWithMembers(Project p) {
        List<ProjectMemberDto> members = memberRepository.findByProjectId(p.getId()).stream()
            .map(mapper::toProjectMemberDto)
            .toList();
        long totalBugs = bugRepository.countByProjectId(p.getId());
        long openBugs = bugRepository.countByProjectIdAndStatusNot(p.getId(), BugStatus.CLOSED);
        return new ProjectDto(
            p.getId(),
            p.getName(),
            p.getDescription(),
            p.getCreatedBy().getId(),
            p.getCreatedBy().getName(),
            p.isActive(),
            p.getCreatedAt(),
            members.size(),
            openBugs,
            totalBugs,
            members
        );
    }
}
