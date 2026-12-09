package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.constraints.*;

public record CreateUserRequest(
    @NotBlank @Size(max = 100) String fullName,
    @NotBlank @Email @Size(max = 150) String email,
    @NotBlank @Size(min = 8, max = 100) String password,
    Long departmentId,
    Long managerId,
    @NotNull Long roleId
) {}
