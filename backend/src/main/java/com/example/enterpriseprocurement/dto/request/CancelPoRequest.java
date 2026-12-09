package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CancelPoRequest(@NotBlank @Size(max = 1000) String reason) {}

