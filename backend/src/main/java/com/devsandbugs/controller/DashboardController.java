package com.devsandbugs.controller;

import com.devsandbugs.dto.DashboardDtos.DashboardSummaryDto;
import com.devsandbugs.dto.DashboardDtos.ProjectStatsDto;
import com.devsandbugs.dto.DashboardDtos.StatusCountDto;
import com.devsandbugs.entity.User;
import com.devsandbugs.service.DashboardService;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public ResponseEntity<DashboardSummaryDto> summary(@AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(dashboardService.getSummary(actor));
    }

    @GetMapping("/bug-status")
    public ResponseEntity<List<StatusCountDto>> bugStatus(@AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(dashboardService.getBugStatusBreakdown(actor));
    }

    @GetMapping("/project-stats")
    public ResponseEntity<List<ProjectStatsDto>> projectStats(@AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(dashboardService.getProjectStats(actor));
    }
}
