package com.devsandbugs.service;

import com.devsandbugs.dto.ProjectDtos.CreateProjectRequest;
import com.devsandbugs.dto.ProjectDtos.ProjectDto;
import com.devsandbugs.dto.ProjectDtos.ProjectMemberDto;
import com.devsandbugs.dto.ProjectDtos.UpdateProjectRequest;
import com.devsandbugs.entity.Project;
import com.devsandbugs.entity.ProjectMember;
import com.devsandbugs.entity.User;
import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.enums.Role;
import com.devsandbugs.exception.BadRequestException;
import com.devsandbugs.exception.ConflictException;
import com.devsandbugs.exception.ForbiddenActionException;
import com.devsandbugs.exception.ResourceNotFoundException;
import com.devsandbugs.mapper.EntityMapper;
import com.devsandbugs.repository.BugRepository;
import com.devsandbugs.repository.ProjectMemberRepository;
import com.devsandbugs.repository.ProjectRepository;
import com.devsandbugs.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final BugRepository bugRepository;
    private final EntityMapper mapper;

    public ProjectService(
        ProjectRepository projectRepository,
        ProjectMemberRepository memberRepository,
        UserRepository userRepository,
        BugRepository bugRepository,
        EntityMapper mapper
    ) {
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
            .orElseThrow(() -> new ResourceNotFoundException("Project #" + id + " not found."));
        if (!canAccessProject(id, actor)) {
            throw new ForbiddenActionException("You do not have access to this project.");
        }
        return toDtoWithMembers(project);
    }

    @Transactional
    public ProjectDto createProject(User actor, CreateProjectRequest req) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenActionException("Only administrators can create projects.");
        }
        String name = req.name().trim();
        if (projectRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("A project named \"" + name + "\" already exists.");
        }

        Project project = new Project();
        project.setName(name);
        project.setDescription(req.description().trim());
        project.setCreatedBy(actor);
        project.setActive(true);
        return toDtoWithMembers(projectRepository.save(project));
    }

    @Transactional
    public ProjectDto updateProject(User actor, Long id, UpdateProjectRequest req) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenActionException("Only administrators can update projects.");
        }
        Project project = projectRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Project #" + id + " not found."));

        if (req.name() != null) {
            String trimmed = req.name().trim();
            if (trimmed.length() < 2) {
                throw new BadRequestException("Project name must be at least 2 characters.");
            }
            if (projectRepository.existsByNameIgnoreCaseAndIdNot(trimmed, id)) {
                throw new ConflictException("A project named \"" + trimmed + "\" already exists.");
            }
            project.setName(trimmed);
        }

        if (req.description() != null) {
            String trimmedDesc = req.description().trim();
            if (trimmedDesc.isEmpty()) {
                throw new BadRequestException("Project description cannot be empty.");
            }
            project.setDescription(trimmedDesc);
        }

        if (req.active() != null) {
            project.setActive(req.active());
        }

        return toDtoWithMembers(projectRepository.save(project));
    }

    @Transactional
    public ProjectDto addMember(User actor, Long projectId, Long targetUserId) {
        Project project = projectRepository.findById(projectId)
            .orElseThrow(() -> new ResourceNotFoundException("Project #" + projectId + " not found."));

        if (!canManageMembers(actor, projectId)) {
            throw new ForbiddenActionException("Only admins or assigned project managers can manage members.");
        }

        User target = userRepository.findById(targetUserId)
            .orElseThrow(() -> new ResourceNotFoundException("User #" + targetUserId + " not found."));
        if (!target.isActive()) {
            throw new BadRequestException("Cannot add a deactivated user to a project.");
        }
        if (memberRepository.existsByProjectIdAndUserId(projectId, targetUserId)) {
            throw new ConflictException(target.getName() + " is already a member of this project.");
        }

        ProjectMember pm = new ProjectMember();
        pm.setProject(project);
        pm.setUser(target);
        memberRepository.save(pm);
        return toDtoWithMembers(project);
    }

    @Transactional
    public void removeMember(User actor, Long projectId, Long targetUserId) {
        if (!projectRepository.existsById(projectId)) {
            throw new ResourceNotFoundException("Project #" + projectId + " not found.");
        }
        if (!canManageMembers(actor, projectId)) {
            throw new ForbiddenActionException("Only admins or assigned project managers can manage members.");
        }

        ProjectMember pm = memberRepository.findByProjectIdAndUserId(projectId, targetUserId)
            .orElseThrow(() -> new ResourceNotFoundException("User is not a member of this project."));
        memberRepository.delete(pm);
    }

    private boolean canManageMembers(User actor, Long projectId) {
        return actor.getRole() == Role.ADMIN
            || (actor.getRole() == Role.MANAGER && memberRepository.existsByProjectIdAndUserId(projectId, actor.getId()));
    }

    private ProjectDto toDtoWithMembers(Project project) {
        List<ProjectMemberDto> members = memberRepository.findByProjectId(project.getId()).stream()
            .map(mapper::toProjectMemberDto)
            .toList();
        long totalBugs = bugRepository.countByProjectId(project.getId());
        long openBugs = bugRepository.countByProjectIdAndStatusNot(project.getId(), BugStatus.CLOSED);
        return new ProjectDto(
            project.getId(),
            project.getName(),
            project.getDescription(),
            project.getCreatedBy().getId(),
            project.getCreatedBy().getName(),
            project.isActive(),
            project.getCreatedAt(),
            members.size(),
            openBugs,
            totalBugs,
            members
        );
    }
}
