package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectStepRequest(@NotBlank @Size(max = 2000) String comment) {}

