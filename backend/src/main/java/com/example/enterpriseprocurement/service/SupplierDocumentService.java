package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.dto.response.SupplierDocumentResponse;
import com.example.enterpriseprocurement.entity.Supplier;
import com.example.enterpriseprocurement.entity.SupplierDocument;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.repository.SupplierDocumentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

/**
 * Supplier document upload, verification and deletion.
 */
@Service
public class SupplierDocumentService {

    private final SupplierDocumentRepository documentRepository;
    private final SupplierService supplierService;
    private final FileStorageService fileStorageService;

    public SupplierDocumentService(
        SupplierDocumentRepository documentRepository,
        SupplierService supplierService,
        FileStorageService fileStorageService
    ) {
        this.documentRepository = documentRepository;
        this.supplierService = supplierService;
        this.fileStorageService = fileStorageService;
    }

    @Transactional
    public SupplierDocumentResponse upload(Long supplierId, String docType, LocalDate expiryDate, MultipartFile file) {
        Supplier supplier = supplierService.findById(supplierId);
        String storedPath = fileStorageService.store(file, supplierId);

        SupplierDocument doc = new SupplierDocument();
        doc.setSupplier(supplier);
        doc.setDocType(docType);
        doc.setFileName(file.getOriginalFilename());
        doc.setFilePath(storedPath);
        doc.setIsVerified(false);
        doc.setExpiryDate(expiryDate);

        return toResponse(documentRepository.save(doc));
    }

    @Transactional(readOnly = true)
    public List<SupplierDocumentResponse> listForSupplier(Long supplierId) {
        supplierService.findById(supplierId);
        return documentRepository.findBySupplier_SupplierId(supplierId).stream()
            .map(this::toResponse).toList();
    }

    @Transactional
    public SupplierDocumentResponse verify(Long supplierId, Long docId, User verifier) {
        SupplierDocument doc = documentRepository.findByDocIdAndSupplier_SupplierId(docId, supplierId)
            .orElseThrow(() -> new ResourceNotFoundException("SupplierDocument", docId));
        doc.setIsVerified(true);
        return toResponse(documentRepository.save(doc));
    }

    @Transactional
    public void delete(Long supplierId, Long docId) {
        SupplierDocument doc = documentRepository.findByDocIdAndSupplier_SupplierId(docId, supplierId)
            .orElseThrow(() -> new ResourceNotFoundException("SupplierDocument", docId));
        if (doc.getFilePath() != null) {
            fileStorageService.delete(doc.getFilePath());
        }
        documentRepository.delete(doc);
    }

    // ── Mapping ───────────────────────────────────────────────────────────────

    private SupplierDocumentResponse toResponse(SupplierDocument d) {
        return new SupplierDocumentResponse(
            d.getDocId(), d.getSupplier().getSupplierId(), d.getDocType(),
            d.getFileName(), d.getFilePath(), d.getIsVerified(), d.getExpiryDate(), d.getCreatedAt());
    }
}
