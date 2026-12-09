package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.constraints.*;

import java.util.List;

public record CreateSupplierRequest(
    @NotBlank @Size(max = 150) String name,
    @Size(max = 100) String contactPerson,
    @NotBlank @Email @Size(max = 150) String email,
    @Size(max = 20) String phone,
    @Size(max = 300) String address,
    @Size(max = 20) String taxId,
    List<Long> categoryIds
) {}
