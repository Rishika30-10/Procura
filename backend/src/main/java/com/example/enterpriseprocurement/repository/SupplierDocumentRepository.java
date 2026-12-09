package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.SupplierDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SupplierDocumentRepository extends JpaRepository<SupplierDocument, Long> {
    List<SupplierDocument> findBySupplier_SupplierId(Long supplierId);
    Optional<SupplierDocument> findByDocIdAndSupplier_SupplierId(Long docId, Long supplierId);
    boolean existsBySupplier_SupplierIdAndIsVerifiedTrue(Long supplierId);
}
