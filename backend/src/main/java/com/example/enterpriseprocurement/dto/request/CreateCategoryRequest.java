package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.constraints.*;

public record CreateCategoryRequest(
    @NotBlank @Size(max = 100) String name,
    @Size(max = 300) String description,
    Long parentCategoryId
) {}
