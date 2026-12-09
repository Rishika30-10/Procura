package com.example.enterpriseprocurement.dto.response;

import com.example.enterpriseprocurement.enums.SupplierStatus;

public record SupplierSummary(Long supplierId, String name, SupplierStatus status) {}

