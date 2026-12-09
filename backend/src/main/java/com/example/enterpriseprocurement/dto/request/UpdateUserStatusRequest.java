package com.example.enterpriseprocurement.dto.request;

import com.example.enterpriseprocurement.enums.UserStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateUserStatusRequest(@NotNull UserStatus status) {}
