package com.devsandbugs.controller;

import com.devsandbugs.dto.ProjectDtos.AddMemberRequest;
import com.devsandbugs.dto.ProjectDtos.CreateProjectRequest;
import com.devsandbugs.dto.ProjectDtos.ProjectDto;
import com.devsandbugs.dto.ProjectDtos.UpdateProjectRequest;
import com.devsandbugs.entity.User;
import com.devsandbugs.service.ProjectService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public ResponseEntity<List<ProjectDto>> listProjects(@AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(projectService.listAccessibleProjects(actor));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProjectDto> getProject(@AuthenticationPrincipal User actor, @PathVariable Long id) {
        return ResponseEntity.ok(projectService.getProjectDetails(actor, id));
    }

    @PostMapping
    public ResponseEntity<ProjectDto> createProject(
        @AuthenticationPrincipal User actor,
        @Valid @RequestBody CreateProjectRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.createProject(actor, request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProjectDto> updateProject(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id,
        @Valid @RequestBody UpdateProjectRequest request
    ) {
        return ResponseEntity.ok(projectService.updateProject(actor, id, request));
    }

    @PostMapping("/{id}/members")
    public ResponseEntity<ProjectDto> addMember(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id,
        @Valid @RequestBody AddMemberRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(projectService.addMember(actor, id, request.userId()));
    }

    @DeleteMapping("/{id}/members/{userId}")
    public ResponseEntity<Void> removeMember(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id,
        @PathVariable Long userId
    ) {
        projectService.removeMember(actor, id, userId);
        return ResponseEntity.noContent().build();
    }
}
