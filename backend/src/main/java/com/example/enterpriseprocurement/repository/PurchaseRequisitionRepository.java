package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.PurchaseRequisition;
import com.example.enterpriseprocurement.enums.PrStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface PurchaseRequisitionRepository extends JpaRepository<PurchaseRequisition, Long> {
    Optional<PurchaseRequisition> findByPrNumber(String prNumber);

    Page<PurchaseRequisition> findByRequester_UserId(Long requesterId, Pageable pageable);
    Page<PurchaseRequisition> findByRequester_UserIdAndStatus(Long requesterId, PrStatus status, Pageable pageable);
    Page<PurchaseRequisition> findByDepartment_DepartmentId(Long departmentId, Pageable pageable);

    /** Requisitions raised by the manager's direct reports (requester.manager_id = managerId). */
    Page<PurchaseRequisition> findByRequester_Manager_UserId(Long managerId, Pageable pageable);
    Page<PurchaseRequisition> findByRequester_Manager_UserIdAndStatus(Long managerId, PrStatus status, Pageable pageable);

    List<PurchaseRequisition> findByStatus(PrStatus status);
    Page<PurchaseRequisition> findByStatus(PrStatus status, Pageable pageable);

    long countByStatus(PrStatus status);
    long countByRequester_UserIdAndStatus(Long requesterId, PrStatus status);

    @Query("SELECT pr FROM PurchaseRequisition pr WHERE pr.status IN :statuses")
    Page<PurchaseRequisition> findByStatusIn(@Param("statuses") List<PrStatus> statuses, Pageable pageable);
}
