package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.dto.request.LoginRequest;
import com.example.enterpriseprocurement.dto.response.LoginResponse;
import com.example.enterpriseprocurement.dto.response.UserResponse;
import com.example.enterpriseprocurement.mapper.UserMapper;
import com.example.enterpriseprocurement.service.CurrentUserService;
import com.example.enterpriseprocurement.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Authentication endpoints.
 * NOTE: This is DEVELOPMENT-ONLY authentication using X-User-Id header.
 * Milestone 4 will replace with JWT Bearer token authentication.
 */
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "Development-mode authentication. Use X-User-Id header for identity.")
public class AuthController {

    private final UserService userService;
    private final CurrentUserService currentUserService;
    private final UserMapper userMapper;

    public AuthController(UserService userService, CurrentUserService currentUserService, UserMapper userMapper) {
        this.userService = userService;
        this.currentUserService = currentUserService;
        this.userMapper = userMapper;
    }

    @PostMapping("/login")
    @Operation(summary = "Login", description = "Validates credentials. Returns userId to use as X-User-Id header.")
    public ResponseEntity<ApiResponse<LoginResponse>> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(userService.login(request)));
    }

    @GetMapping("/me")
    @Operation(summary = "Get current user profile", description = "Returns the profile of the user identified by X-User-Id header.")
    public ResponseEntity<ApiResponse<UserResponse>> me() {
        return ResponseEntity.ok(ApiResponse.ok(userMapper.toResponse(currentUserService.currentUser())));
    }
}
