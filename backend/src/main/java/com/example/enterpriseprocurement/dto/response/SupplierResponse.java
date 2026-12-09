package com.example.enterpriseprocurement.dto.response;

import com.example.enterpriseprocurement.enums.SupplierStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record SupplierResponse(
    Long supplierId,
    String name,
    String contactPerson,
    String email,
    String phone,
    String address,
    String taxId,
    SupplierStatus status,
    BigDecimal rating,
    LocalDateTime registeredOn,
    List<CategoryResponse> categories,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
