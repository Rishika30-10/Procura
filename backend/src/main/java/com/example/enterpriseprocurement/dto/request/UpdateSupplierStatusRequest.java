package com.example.enterpriseprocurement.dto.request;

import com.example.enterpriseprocurement.enums.SupplierStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateSupplierStatusRequest(@NotNull SupplierStatus status) {}
