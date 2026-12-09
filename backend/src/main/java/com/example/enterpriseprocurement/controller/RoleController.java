package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.dto.response.RoleResponse;
import com.example.enterpriseprocurement.service.CurrentUserService;
import com.example.enterpriseprocurement.service.RoleService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/roles")
@Tag(name = "Roles", description = "Role retrieval")
public class RoleController {

    private final RoleService roleService;
    private final CurrentUserService currentUserService;

    public RoleController(RoleService roleService, CurrentUserService currentUserService) {
        this.roleService = roleService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<RoleResponse>>> getAll() {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok(roleService.getAll()));
    }
}
