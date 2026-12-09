package com.example.enterpriseprocurement.repository;

import com.example.enterpriseprocurement.entity.Item;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ItemRepository extends JpaRepository<Item, Long> {
    boolean existsByName(String name);

    Page<Item> findByCategory_CategoryId(Long categoryId, Pageable pageable);

    @Query("SELECT i FROM Item i WHERE i.isActive = true " +
           "AND (:search IS NULL OR LOWER(i.name) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Item> findActiveItems(@Param("search") String search, Pageable pageable);
}
