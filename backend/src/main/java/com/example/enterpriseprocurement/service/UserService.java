package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.dto.request.*;
import com.example.enterpriseprocurement.dto.response.LoginResponse;
import com.example.enterpriseprocurement.dto.response.UserResponse;
import com.example.enterpriseprocurement.entity.*;
import com.example.enterpriseprocurement.enums.UserStatus;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.exception.ForbiddenException;
import com.example.enterpriseprocurement.exception.ResourceNotFoundException;
import com.example.enterpriseprocurement.mapper.UserMapper;
import com.example.enterpriseprocurement.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;

    public UserService(UserRepository userRepository, DepartmentRepository departmentRepository,
                       RoleRepository roleRepository, PasswordEncoder passwordEncoder, UserMapper userMapper) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.userMapper = userMapper;
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new BusinessException("EMAIL_EXISTS", "A user with email '" + request.email() + "' already exists.");
        }
        Role role = roleRepository.findById(request.roleId())
            .orElseThrow(() -> new ResourceNotFoundException("Role", request.roleId()));

        User user = new User();
        user.setEmail(request.email());
        user.setFullName(request.fullName());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setStatus(UserStatus.ACTIVE);

        if (request.departmentId() != null) {
            Department department = departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", request.departmentId()));
            user.setDepartment(department);
        }
        if (request.managerId() != null) {
            User manager = userRepository.findById(request.managerId())
                .orElseThrow(() -> new ResourceNotFoundException("Manager User", request.managerId()));
            user.setManager(manager);
        }

        user.getRoles().add(role);
        return userMapper.toResponse(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public Page<UserResponse> getAllUsers(int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by("userId"));
        return userRepository.findAll(pageable).map(userMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        return userMapper.toResponse(findUserOrThrow(id));
    }

    @Transactional
    public UserResponse updateUser(Long id, UpdateUserRequest request) {
        User user = findUserOrThrow(id);
        if (request.fullName() != null) user.setFullName(request.fullName());
        if (request.departmentId() != null) {
            Department dept = departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", request.departmentId()));
            user.setDepartment(dept);
        }
        if (request.managerId() != null) {
            if (request.managerId().equals(id)) {
                throw new BusinessException("SELF_MANAGER", "A user cannot be their own manager.");
            }
            User mgr = userRepository.findById(request.managerId())
                .orElseThrow(() -> new ResourceNotFoundException("Manager User", request.managerId()));
            user.setManager(mgr);
        }
        return userMapper.toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateUserStatus(Long id, UpdateUserStatusRequest request) {
        User user = findUserOrThrow(id);
        user.setStatus(request.status());
        return userMapper.toResponse(userRepository.save(user));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request, User currentUser) {
        User user = findUserOrThrow(userId);
        boolean isSelf = currentUser.getUserId().equals(userId);
        boolean isAdmin = currentUser.hasRole("ADMIN");
        if (!isSelf && !isAdmin) {
            throw new ForbiddenException("Cannot change another user's password.");
        }
        if (isSelf && !passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException("WRONG_PASSWORD", "Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
            .orElseThrow(() -> new BusinessException("INVALID_CREDENTIALS", "Invalid email or password."));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BusinessException("INVALID_CREDENTIALS", "Invalid email or password.");
        }
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new BusinessException("ACCOUNT_INACTIVE", "Account is not active. Status: " + user.getStatus());
        }
        List<String> roles = user.getRoles().stream().map(Role::getRoleName).sorted().toList();
        return new LoginResponse(user.getUserId(), user.getEmail(), user.getFullName(), roles,
            "Login successful. Use X-User-Id: " + user.getUserId() + " header for subsequent requests.");
    }

    private User findUserOrThrow(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User", id));
    }
}
