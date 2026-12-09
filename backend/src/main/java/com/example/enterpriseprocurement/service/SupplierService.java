package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.dto.request.CreateSupplierRequest;
import com.example.enterpriseprocurement.dto.request.UpdateSupplierStatusRequest;
import com.example.enterpriseprocurement.dto.response.CategoryResponse;
import com.example.enterpriseprocurement.dto.response.SupplierResponse;
import com.example.enterpriseprocurement.dto.response.SupplierSummary;
import com.example.enterpriseprocurement.entity.Category;
import com.example.enterpriseprocurement.entity.Supplier;
import com.example.enterpriseprocurement.enums.SupplierStatus;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.repository.CategoryRepository;
import com.example.enterpriseprocurement.repository.SupplierDocumentRepository;
import com.example.enterpriseprocurement.repository.SupplierRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Supplier CRUD and status management. Business rules live here, controllers stay thin.
 */
@Service
public class SupplierService {

    private final SupplierRepository supplierRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierDocumentRepository documentRepository;

    public SupplierService(
        SupplierRepository supplierRepository,
        CategoryRepository categoryRepository,
        SupplierDocumentRepository documentRepository
    ) {
        this.supplierRepository = supplierRepository;
        this.categoryRepository = categoryRepository;
        this.documentRepository = documentRepository;
    }

    @Transactional
    public SupplierResponse create(CreateSupplierRequest req) {
        if (supplierRepository.existsByEmail(req.email())) {
            throw new BusinessException("SUPPLIER_EMAIL_EXISTS",
                "A supplier with email '" + req.email() + "' already exists.");
        }
        if (req.taxId() != null && !req.taxId().isBlank() && supplierRepository.existsByTaxId(req.taxId())) {
            throw new BusinessException("SUPPLIER_TAX_ID_EXISTS",
                "A supplier with tax ID '" + req.taxId() + "' already exists.");
        }

        Supplier supplier = new Supplier();
        supplier.setName(req.name());
        supplier.setContactPerson(req.contactPerson());
        supplier.setEmail(req.email());
        supplier.setPhone(req.phone());
        supplier.setAddress(req.address());
        supplier.setTaxId(req.taxId());
        supplier.setStatus(SupplierStatus.PENDING);

        if (req.categoryIds() != null && !req.categoryIds().isEmpty()) {
            supplier.setCategories(resolveCategories(req.categoryIds()));
        }

        return toResponse(supplierRepository.save(supplier));
    }

    @Transactional(readOnly = true)
    public Page<SupplierResponse> list(SupplierStatus status, String search, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by("name").ascending());
        return supplierRepository.findWithFilters(status, search, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public SupplierResponse getById(Long id) {
        return toResponse(findById(id));
    }

    @Transactional
    public SupplierResponse update(Long id, CreateSupplierRequest req) {
        Supplier supplier = findById(id);

        if (!req.email().equalsIgnoreCase(supplier.getEmail()) && supplierRepository.existsByEmail(req.email())) {
            throw new BusinessException("SUPPLIER_EMAIL_EXISTS",
                "A supplier with email '" + req.email() + "' already exists.");
        }
        if (req.taxId() != null && !req.taxId().isBlank()
                && !req.taxId().equals(supplier.getTaxId())
                && supplierRepository.existsByTaxId(req.taxId())) {
            throw new BusinessException("SUPPLIER_TAX_ID_EXISTS",
                "A supplier with tax ID '" + req.taxId() + "' already exists.");
        }

        supplier.setName(req.name());
        supplier.setContactPerson(req.contactPerson());
        supplier.setEmail(req.email());
        supplier.setPhone(req.phone());
        supplier.setAddress(req.address());
        supplier.setTaxId(req.taxId());

        if (req.categoryIds() != null) {
            supplier.setCategories(resolveCategories(req.categoryIds()));
        }

        return toResponse(supplierRepository.save(supplier));
    }

    @Transactional
    public SupplierResponse updateStatus(Long id, UpdateSupplierStatusRequest req) {
        Supplier supplier = findById(id);

        // Spec: an unverified supplier cannot be activated
        if (req.status() == SupplierStatus.ACTIVE
                && !documentRepository.existsBySupplier_SupplierIdAndIsVerifiedTrue(id)) {
            throw new BusinessException("SUPPLIER_NOT_VERIFIED",
                "Supplier '" + supplier.getName() +
                "' has no verified document and cannot be activated.");
        }

        supplier.setStatus(req.status());
        return toResponse(supplierRepository.save(supplier));
    }

    // ── Helpers used by dependent services ────────────────────────────────────

    public Supplier findById(Long id) {
        return supplierRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Supplier", id));
    }

    public SupplierSummary toSummary(Supplier s) {
        return new SupplierSummary(s.getSupplierId(), s.getName(), s.getStatus());
    }

    public SupplierResponse toResponse(Supplier s) {
        List<CategoryResponse> cats = s.getCategories() == null ? Collections.emptyList() :
            s.getCategories().stream()
                .map(c -> new CategoryResponse(c.getCategoryId(), c.getName(), c.getDescription(),
                    c.getParentCategory() == null ? null : c.getParentCategory().getCategoryId(),
                    c.getCreatedAt(), c.getUpdatedAt()))
                .toList();

        return new SupplierResponse(
            s.getSupplierId(), s.getName(), s.getContactPerson(), s.getEmail(), s.getPhone(),
            s.getAddress(), s.getTaxId(), s.getStatus(), s.getRating(), s.getRegisteredOn(),
            cats, s.getCreatedAt(), s.getUpdatedAt()
        );
    }

    private Set<Category> resolveCategories(List<Long> categoryIds) {
        Set<Category> categories = new HashSet<>();
        for (Long categoryId : categoryIds) {
            categories.add(categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId)));
        }
        return categories;
    }
}
