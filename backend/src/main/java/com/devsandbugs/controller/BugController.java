package com.devsandbugs.controller;

import com.devsandbugs.dto.BugDtos.*;
import com.devsandbugs.dto.PageResponse;
import com.devsandbugs.entity.User;
import com.devsandbugs.enums.BugPriority;
import com.devsandbugs.enums.BugSeverity;
import com.devsandbugs.enums.BugStatus;
import com.devsandbugs.service.BugService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class BugController {

    private final BugService bugService;

    public BugController(BugService bugService) {
        this.bugService = bugService;
    }

    @GetMapping("/bugs")
    public ResponseEntity<PageResponse<BugDto>> listBugs(
        @AuthenticationPrincipal User actor,
        @RequestParam(required = false) Long projectId,
        @RequestParam(required = false) BugStatus status,
        @RequestParam(required = false) BugSeverity severity,
        @RequestParam(required = false) BugPriority priority,
        @RequestParam(required = false) Long assignedToId,
        @RequestParam(required = false) String search,
        @RequestParam(defaultValue = "updatedAt") String sortBy,
        @RequestParam(defaultValue = "desc") String sortDir,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
            bugService.listBugs(actor, projectId, status, severity, priority, assignedToId, search, sortBy, sortDir, page, size)
        );
    }

    @GetMapping("/projects/{id}/bugs")
    public ResponseEntity<PageResponse<BugDto>> listProjectBugs(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id,
        @RequestParam(required = false) BugStatus status,
        @RequestParam(required = false) BugSeverity severity,
        @RequestParam(required = false) BugPriority priority,
        @RequestParam(required = false) Long assignedToId,
        @RequestParam(required = false) String search,
        @RequestParam(defaultValue = "updatedAt") String sortBy,
        @RequestParam(defaultValue = "desc") String sortDir,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
            bugService.listProjectBugs(actor, id, status, severity, priority, assignedToId, search, sortBy, sortDir, page, size)
        );
    }

    @GetMapping("/bugs/my-assigned")
    public ResponseEntity<List<BugDto>> myAssigned(
        @AuthenticationPrincipal User actor,
        @RequestParam(required = false) BugStatus status
    ) {
        return ResponseEntity.ok(bugService.listMyAssigned(actor, status));
    }

    @GetMapping("/bugs/{id}")
    public ResponseEntity<BugDto> getBug(@AuthenticationPrincipal User actor, @PathVariable Long id) {
        return ResponseEntity.ok(bugService.getBug(actor, id));
    }

    @PostMapping("/bugs")
    public ResponseEntity<BugDto> createBug(
        @AuthenticationPrincipal User actor,
        @Valid @RequestBody CreateBugRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bugService.createBug(actor, request));
    }

    @PutMapping("/bugs/{id}")
    public ResponseEntity<BugDto> updateBug(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id,
        @Valid @RequestBody UpdateBugRequest request
    ) {
        return ResponseEntity.ok(bugService.updateBug(actor, id, request));
    }

    @PatchMapping("/bugs/{id}/assign")
    public ResponseEntity<BugDto> assignBug(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id,
        @Valid @RequestBody AssignBugRequest request
    ) {
        return ResponseEntity.ok(bugService.assignBug(actor, id, request.assigneeId()));
    }

    @PatchMapping("/bugs/{id}/status")
    public ResponseEntity<BugDto> changeStatus(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id,
        @Valid @RequestBody ChangeStatusRequest request
    ) {
        return ResponseEntity.ok(bugService.changeStatus(actor, id, request.status()));
    }

    @PostMapping("/bugs/recommend-priority")
    public ResponseEntity<PriorityRecommendationDto> recommendPriority(
        @Valid @RequestBody PriorityRecommendationRequest request
    ) {
        return ResponseEntity.ok(bugService.recommendPriority(request));
    }

    @GetMapping("/bugs/{id}/history")
    public ResponseEntity<List<BugHistoryDto>> getHistory(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id
    ) {
        return ResponseEntity.ok(bugService.getHistory(actor, id));
    }
}
