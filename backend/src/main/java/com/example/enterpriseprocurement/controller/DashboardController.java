package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.dto.response.DashboardResponse;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.service.CurrentUserService;
import com.example.enterpriseprocurement.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
@Tag(name = "Dashboard", description = "Executive dashboard and KPI summary")
public class DashboardController {

    private final DashboardService dashboardService;
    private final CurrentUserService currentUserService;

    public DashboardController(DashboardService dashboardService, CurrentUserService currentUserService) {
        this.dashboardService = dashboardService;
        this.currentUserService = currentUserService;
    }

    @GetMapping({"", "/summary"})
    @Operation(summary = "Dashboard KPIs, scoped to the caller's role (any authenticated user)")
    public ResponseEntity<ApiResponse<DashboardResponse>> getDashboard() {
        User actor = currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getDashboard(actor)));
    }
}
