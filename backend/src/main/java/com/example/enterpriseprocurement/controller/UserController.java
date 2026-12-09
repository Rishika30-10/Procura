package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.common.response.PagedResponse;
import com.example.enterpriseprocurement.dto.request.*;
import com.example.enterpriseprocurement.dto.response.UserResponse;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.service.CurrentUserService;
import com.example.enterpriseprocurement.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@Tag(name = "Users", description = "User management — ADMIN only")
public class UserController {

    private final UserService userService;
    private final CurrentUserService currentUserService;

    public UserController(UserService userService, CurrentUserService currentUserService) {
        this.userService = userService;
        this.currentUserService = currentUserService;
    }

    @PostMapping
    @Operation(summary = "Create user (ADMIN)")
    public ResponseEntity<ApiResponse<UserResponse>> create(@Valid @RequestBody CreateUserRequest request) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(userService.createUser(request)));
    }

    @GetMapping
    @Operation(summary = "List all users (ADMIN, PROCUREMENT)")
    public ResponseEntity<ApiResponse<PagedResponse<UserResponse>>> list(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN, AppConstants.ROLE_PROCUREMENT);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(userService.getAllUsers(page, size))));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get user by ID (ADMIN, PROCUREMENT)")
    public ResponseEntity<ApiResponse<UserResponse>> getById(@PathVariable Long id) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN, AppConstants.ROLE_PROCUREMENT);
        return ResponseEntity.ok(ApiResponse.ok(userService.getUserById(id)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update user (ADMIN)")
    public ResponseEntity<ApiResponse<UserResponse>> update(@PathVariable Long id, @Valid @RequestBody UpdateUserRequest request) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok(userService.updateUser(id, request)));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update user status (ADMIN)")
    public ResponseEntity<ApiResponse<UserResponse>> updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateUserStatusRequest request) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok(userService.updateUserStatus(id, request)));
    }

    @PutMapping("/{id}/password")
    @Operation(summary = "Change user password (ADMIN or self)")
    public ResponseEntity<ApiResponse<Void>> changePassword(@PathVariable Long id, @Valid @RequestBody ChangePasswordRequest request) {
        User currentUser = currentUserService.currentUser();
        userService.changePassword(id, request, currentUser);
        return ResponseEntity.ok(ApiResponse.noContent("Password changed successfully."));
    }
}
