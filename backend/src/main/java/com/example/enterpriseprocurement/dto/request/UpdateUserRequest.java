package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.constraints.*;

public record UpdateUserRequest(
    @Size(max = 100) String fullName,
    Long departmentId,
    Long managerId
) {}
