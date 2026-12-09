package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.enums.UserStatus;
import com.example.enterpriseprocurement.exception.ForbiddenException;
import com.example.enterpriseprocurement.exception.UnauthorizedException;
import com.example.enterpriseprocurement.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Arrays;

/**
 * Resolves the current acting user from the X-User-Id development header.
 *
 * DEVELOPMENT-ONLY: The X-User-Id header is not secure for production use.
 * Clients can forge this header. Milestone 4 replaces this with JWT authentication
 * via Spring Security without changing domain services.
 */
@Service
public class CurrentUserService {

    private final UserRepository userRepository;

    public CurrentUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /**
     * Resolves the current user from X-User-Id header.
     * @throws UnauthorizedException if header is missing, user not found, or user is not ACTIVE
     */
    @Transactional(readOnly = true)
    public User currentUser() {
        HttpServletRequest request = getCurrentRequest();
        String headerValue = request.getHeader(AppConstants.USER_ID_HEADER);

        if (headerValue == null || headerValue.isBlank()) {
            throw new UnauthorizedException("Missing required header: " + AppConstants.USER_ID_HEADER +
                ". Use your numeric user ID (e.g., X-User-Id: 1).");
        }

        long userId;
        try {
            userId = Long.parseLong(headerValue.trim());
        } catch (NumberFormatException e) {
            throw new UnauthorizedException("Invalid " + AppConstants.USER_ID_HEADER + " header value: '" +
                headerValue + "'. Must be a numeric user ID.");
        }

        // Roles and department are fetched eagerly: this entity is detached once the read-only
        // transaction commits, and callers use hasRole()/getDepartment() on it.
        User user = userRepository.findWithRolesById(userId)
            .orElseThrow(() -> new UnauthorizedException("User not found with id: " + userId));

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new UnauthorizedException("User account is not active. Status: " + user.getStatus());
        }

        return user;
    }

    /** Returns the current user's ID. */
    @Transactional(readOnly = true)
    public Long currentUserId() {
        return currentUser().getUserId();
    }

    /**
     * Checks if the current user has at least one of the specified roles.
     * @return true if user has any of the given roles
     */
    @Transactional(readOnly = true)
    public boolean hasAnyRole(String... roleNames) {
        User user = currentUser();
        return Arrays.stream(roleNames)
            .anyMatch(user::hasRole);
    }

    /**
     * Enforces role check. Throws ForbiddenException if user has none of the required roles.
     */
    @Transactional(readOnly = true)
    public User requireAnyRole(String... roleNames) {
        User user = currentUser();
        boolean hasRole = Arrays.stream(roleNames).anyMatch(user::hasRole);
        if (!hasRole) {
            throw new ForbiddenException("Access denied. Required role(s): " + Arrays.toString(roleNames) +
                ". Your roles: " + user.getRoles().stream()
                    .map(r -> r.getRoleName())
                    .reduce((a, b) -> a + ", " + b).orElse("none"));
        }
        return user;
    }

    /**
     * Verifies the current user is the owner of a resource or has admin/procurement access.
     */
    @Transactional(readOnly = true)
    public void requireOwnerOrRole(Long ownerId, String... roleNames) {
        User user = currentUser();
        boolean isOwner = user.getUserId().equals(ownerId);
        boolean hasRole = Arrays.stream(roleNames).anyMatch(user::hasRole);
        if (!isOwner && !hasRole) {
            throw new ForbiddenException("Access denied. You are not the owner of this resource and do not have required role(s).");
        }
    }

    /**
     * Verifies the current user IS the owner. Used for strictly owner-only operations.
     */
    @Transactional(readOnly = true)
    public void requireOwner(Long ownerId) {
        User user = currentUser();
        if (!user.getUserId().equals(ownerId)) {
            throw new ForbiddenException("Access denied. Only the owner of this resource can perform this action.");
        }
    }

    /**
     * Checks if the current user belongs to a specific department.
     */
    @Transactional(readOnly = true)
    public boolean isInDepartment(Long departmentId) {
        User user = currentUser();
        return user.getDepartment() != null && user.getDepartment().getDepartmentId().equals(departmentId);
    }

    private HttpServletRequest getCurrentRequest() {
        ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attrs == null) {
            throw new UnauthorizedException("No HTTP request context available.");
        }
        return attrs.getRequest();
    }
}
