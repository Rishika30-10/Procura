package com.example.enterpriseprocurement.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record SupplierDocumentResponse(
    Long docId,
    Long supplierId,
    String docType,
    String fileName,
    String filePath,
    Boolean isVerified,
    LocalDate expiryDate,
    LocalDateTime createdAt
) {}
