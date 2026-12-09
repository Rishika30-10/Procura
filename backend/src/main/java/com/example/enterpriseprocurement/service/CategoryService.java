package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.dto.request.CreateCategoryRequest;
import com.example.enterpriseprocurement.dto.response.CategoryResponse;
import com.example.enterpriseprocurement.entity.Category;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Transactional
    public CategoryResponse create(CreateCategoryRequest request) {
        if (categoryRepository.existsByName(request.name())) {
            throw new BusinessException("CAT_EXISTS", "Category '" + request.name() + "' already exists.");
        }
        Category cat = new Category();
        cat.setName(request.name());
        cat.setDescription(request.description());
        if (request.parentCategoryId() != null) {
            cat.setParentCategory(findOrThrow(request.parentCategoryId()));
        }
        return toResponse(categoryRepository.save(cat));
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getAll() {
        return categoryRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    @Transactional
    public CategoryResponse update(Long id, CreateCategoryRequest request) {
        Category cat = findOrThrow(id);
        cat.setName(request.name());
        cat.setDescription(request.description());
        if (request.parentCategoryId() != null) {
            if (request.parentCategoryId().equals(id)) {
                throw new BusinessException("CAT_SELF_PARENT", "A category cannot be its own parent.");
            }
            cat.setParentCategory(findOrThrow(request.parentCategoryId()));
        } else {
            cat.setParentCategory(null);
        }
        return toResponse(categoryRepository.save(cat));
    }

    public Category findOrThrow(Long id) {
        return categoryRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Category", id));
    }

    CategoryResponse toResponse(Category c) {
        return new CategoryResponse(c.getCategoryId(), c.getName(), c.getDescription(),
            c.getParentCategory() == null ? null : c.getParentCategory().getCategoryId(),
            c.getCreatedAt(), c.getUpdatedAt());
    }
}
