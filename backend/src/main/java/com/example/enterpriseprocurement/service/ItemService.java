package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.dto.request.CreateItemRequest;
import com.example.enterpriseprocurement.dto.response.CategoryResponse;
import com.example.enterpriseprocurement.dto.response.ItemResponse;
import com.example.enterpriseprocurement.entity.Category;
import com.example.enterpriseprocurement.entity.Item;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.repository.CategoryRepository;
import com.example.enterpriseprocurement.repository.ItemRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class ItemService {

    private final ItemRepository itemRepository;
    private final CategoryRepository categoryRepository;

    public ItemService(ItemRepository itemRepository, CategoryRepository categoryRepository) {
        this.itemRepository = itemRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional
    public ItemResponse create(CreateItemRequest request) {
        if (itemRepository.existsByName(request.name())) {
            throw new BusinessException("ITEM_EXISTS", "Item '" + request.name() + "' already exists.");
        }
        Item item = new Item();
        item.setName(request.name());
        item.setUnit(request.unit());
        item.setStandardPrice(request.standardPrice() != null ? request.standardPrice() : BigDecimal.ZERO);
        item.setIsActive(request.isActive() == null || request.isActive());
        item.setCategory(resolveCategory(request.categoryId()));
        return toResponse(itemRepository.save(item));
    }

    @Transactional(readOnly = true)
    public Page<ItemResponse> getAll(String search, Long categoryId, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by("name"));
        Page<Item> items = categoryId != null
            ? itemRepository.findByCategory_CategoryId(categoryId, pageable)
            : itemRepository.findActiveItems(search, pageable);
        return items.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public ItemResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    @Transactional
    public ItemResponse update(Long id, CreateItemRequest request) {
        Item item = findOrThrow(id);
        item.setName(request.name());
        item.setUnit(request.unit());
        if (request.standardPrice() != null) item.setStandardPrice(request.standardPrice());
        if (request.isActive() != null) item.setIsActive(request.isActive());
        item.setCategory(resolveCategory(request.categoryId()));
        return toResponse(itemRepository.save(item));
    }

    @Transactional
    public ItemResponse toggleActive(Long id, Boolean isActive) {
        Item item = findOrThrow(id);
        item.setIsActive(isActive);
        return toResponse(itemRepository.save(item));
    }

    public Item findOrThrow(Long id) {
        return itemRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Item", id));
    }

    private Category resolveCategory(Long categoryId) {
        return categoryRepository.findById(categoryId)
            .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId));
    }

    ItemResponse toResponse(Item i) {
        Category c = i.getCategory();
        CategoryResponse catResp = c == null ? null :
            new CategoryResponse(c.getCategoryId(), c.getName(), c.getDescription(),
                c.getParentCategory() == null ? null : c.getParentCategory().getCategoryId(),
                c.getCreatedAt(), c.getUpdatedAt());
        return new ItemResponse(i.getItemId(), i.getName(), i.getUnit(), i.getStandardPrice(),
            i.getIsActive(), catResp, i.getCreatedAt(), i.getUpdatedAt());
    }
}
