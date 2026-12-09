package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
    boolean existsByName(String name);
}
