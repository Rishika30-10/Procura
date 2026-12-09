package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.enums.UserStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);

    /** Loads roles and department eagerly so the detached current-user principal can be checked outside a transaction. */
    @EntityGraph(attributePaths = {"roles", "department"})
    @Query("SELECT u FROM User u WHERE u.userId = :userId")
    Optional<User> findWithRolesById(@Param("userId") Long userId);
    boolean existsByEmail(String email);
    Page<User> findAll(Pageable pageable);

    @Query("SELECT u FROM User u JOIN u.roles r WHERE r.roleName = :roleName AND u.status = 'ACTIVE'")
    List<User> findActiveUsersByRole(@Param("roleName") String roleName);

    @Query("SELECT u FROM User u JOIN u.roles r WHERE r.roleName = :roleName AND u.department.departmentId = :deptId AND u.status = 'ACTIVE'")
    List<User> findActiveUsersByRoleAndDepartment(@Param("roleName") String roleName, @Param("deptId") Long deptId);

    List<User> findByDepartment_DepartmentIdAndStatus(Long departmentId, UserStatus status);
}
