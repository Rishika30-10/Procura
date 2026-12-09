package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.dto.request.CreateDepartmentRequest;
import com.example.enterpriseprocurement.dto.request.UpdateDepartmentRequest;
import com.example.enterpriseprocurement.dto.response.DepartmentResponse;
import com.example.enterpriseprocurement.dto.response.UserSummary;
import com.example.enterpriseprocurement.entity.Department;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.repository.DepartmentRepository;
import com.example.enterpriseprocurement.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;

    public DepartmentService(DepartmentRepository departmentRepository, UserRepository userRepository) {
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public DepartmentResponse create(CreateDepartmentRequest request) {
        if (departmentRepository.existsByName(request.name())) {
            throw new BusinessException("DEPT_EXISTS", "Department '" + request.name() + "' already exists.");
        }
        Department dept = new Department();
        dept.setName(request.name());
        dept.setBudgetLimit(request.budgetLimit());
        dept.setIsActive(true);
        if (request.headUserId() != null) {
            dept.setHeadUser(resolveHead(request.headUserId()));
        }
        return toResponse(departmentRepository.save(dept));
    }

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAll() {
        return departmentRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public DepartmentResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    @Transactional
    public DepartmentResponse update(Long id, UpdateDepartmentRequest request) {
        Department dept = findOrThrow(id);
        if (request.name() != null) dept.setName(request.name());
        if (request.budgetLimit() != null) dept.setBudgetLimit(request.budgetLimit());
        if (request.isActive() != null) dept.setIsActive(request.isActive());
        if (request.headUserId() != null) {
            dept.setHeadUser(resolveHead(request.headUserId()));
        }
        return toResponse(departmentRepository.save(dept));
    }

    private User resolveHead(Long headUserId) {
        return userRepository.findById(headUserId)
            .orElseThrow(() -> new ResourceNotFoundException("User", headUserId));
    }

    private Department findOrThrow(Long id) {
        return departmentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Department", id));
    }

    private DepartmentResponse toResponse(Department d) {
        UserSummary head = d.getHeadUser() != null
            ? new UserSummary(d.getHeadUser().getUserId(), d.getHeadUser().getFullName(),
                d.getHeadUser().getEmail())
            : null;
        return new DepartmentResponse(d.getDepartmentId(), d.getName(),
            d.getBudgetLimit(), d.getIsActive(), head, d.getCreatedAt(), d.getUpdatedAt());
    }
}
