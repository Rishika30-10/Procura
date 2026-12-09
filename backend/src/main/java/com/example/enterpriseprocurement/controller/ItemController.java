package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.common.response.PagedResponse;
import com.example.enterpriseprocurement.dto.request.CreateItemRequest;
import com.example.enterpriseprocurement.dto.response.ItemResponse;
import com.example.enterpriseprocurement.service.CurrentUserService;
import com.example.enterpriseprocurement.service.ItemService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/items")
@Tag(name = "Items", description = "Item catalog management")
public class ItemController {

    private final ItemService itemService;
    private final CurrentUserService currentUserService;

    public ItemController(ItemService itemService, CurrentUserService currentUserService) {
        this.itemService = itemService;
        this.currentUserService = currentUserService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ItemResponse>> create(@Valid @RequestBody CreateItemRequest request) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(itemService.create(request)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<ItemResponse>>> getAll(
        @RequestParam(required = false) String search,
        @RequestParam(required = false) Long categoryId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size) {
        currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok(
            PagedResponse.from(itemService.getAll(search, categoryId, page, size))));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ItemResponse>> getById(@PathVariable Long id) {
        currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok(itemService.getById(id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ItemResponse>> update(
        @PathVariable Long id, @Valid @RequestBody CreateItemRequest request) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok(itemService.update(id, request)));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<ItemResponse>> updateStatus(
        @PathVariable Long id, @RequestParam Boolean isActive) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok(itemService.toggleActive(id, isActive)));
    }
}
