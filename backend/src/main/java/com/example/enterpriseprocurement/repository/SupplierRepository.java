package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.Supplier;
import com.example.enterpriseprocurement.enums.SupplierStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface SupplierRepository extends JpaRepository<Supplier, Long> {
    List<Supplier> findByStatus(SupplierStatus status);
    long countByStatus(SupplierStatus status);

    // Mirrors ux_suppliers_tax_id (unique whenever tax_id is not null)
    boolean existsByTaxId(String taxId);
    boolean existsByEmail(String email);

    @Query("SELECT s FROM Supplier s WHERE " +
           "(:status IS NULL OR s.status = :status) AND " +
           "(:search IS NULL OR LOWER(s.name) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Supplier> findWithFilters(@Param("status") SupplierStatus status, @Param("search") String search, Pageable pageable);
}
