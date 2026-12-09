package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {
    boolean existsByName(String name);
}
