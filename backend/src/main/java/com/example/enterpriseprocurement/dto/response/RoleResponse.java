package com.example.enterpriseprocurement.dto.response;

import java.time.LocalDateTime;

public record RoleResponse(Long roleId, String roleName, String description, LocalDateTime createdAt) {}
