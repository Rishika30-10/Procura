package com.example.enterpriseprocurement.dto.response;

import com.example.enterpriseprocurement.enums.UserStatus;

import java.time.LocalDateTime;
import java.util.List;

public record UserResponse(
    Long userId,
    String email,
    String fullName,
    UserStatus status,
    DepartmentSummary department,
    UserSummary manager,
    List<String> roles,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
