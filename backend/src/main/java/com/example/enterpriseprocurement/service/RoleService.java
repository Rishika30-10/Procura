package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.dto.response.RoleResponse;
import com.example.enterpriseprocurement.repository.RoleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class RoleService {

    private final RoleRepository roleRepository;

    public RoleService(RoleRepository roleRepository) {
        this.roleRepository = roleRepository;
    }

    @Transactional(readOnly = true)
    public List<RoleResponse> getAll() {
        return roleRepository.findAll().stream()
            .map(r -> new RoleResponse(r.getRoleId(), r.getRoleName(), r.getDescription(), r.getCreatedAt()))
            .toList();
    }
}
