package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.dto.request.CreateDepartmentRequest;
import com.example.enterpriseprocurement.dto.request.UpdateDepartmentRequest;
import com.example.enterpriseprocurement.dto.response.DepartmentResponse;
import com.example.enterpriseprocurement.service.CurrentUserService;
import com.example.enterpriseprocurement.service.DepartmentService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/departments")
@Tag(name = "Departments", description = "Department management")
public class DepartmentController {

    private final DepartmentService departmentService;
    private final CurrentUserService currentUserService;

    public DepartmentController(DepartmentService departmentService, CurrentUserService currentUserService) {
        this.departmentService = departmentService;
        this.currentUserService = currentUserService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<DepartmentResponse>> create(@Valid @RequestBody CreateDepartmentRequest request) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.created(departmentService.create(request)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<DepartmentResponse>>> getAll() {
        currentUserService.currentUser(); // master data is readable by any authenticated user
        return ResponseEntity.ok(ApiResponse.ok(departmentService.getAll()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<DepartmentResponse>> getById(@PathVariable Long id) {
        currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok(departmentService.getById(id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<DepartmentResponse>> update(
        @PathVariable Long id, @Valid @RequestBody UpdateDepartmentRequest request) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok(departmentService.update(id, request)));
    }
}
