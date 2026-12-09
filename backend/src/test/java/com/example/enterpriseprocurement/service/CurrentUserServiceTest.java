package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.entity.Role;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.enums.UserStatus;
import com.example.enterpriseprocurement.exception.ForbiddenException;
import com.example.enterpriseprocurement.exception.UnauthorizedException;
import com.example.enterpriseprocurement.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

/**
 * Unit tests for CurrentUserService.
 * Validates X-User-Id header resolution, ACTIVE status enforcement, and role checks.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("CurrentUserService")
class CurrentUserServiceTest {

    @Mock private UserRepository userRepository;

    @InjectMocks
    private CurrentUserService currentUserService;

    @Mock private HttpServletRequest request;
    @Mock private ServletRequestAttributes requestAttributes;

    private MockedStatic<RequestContextHolder> rchMock;

    @BeforeEach
    void setUpRequestContext() {
        rchMock = mockStatic(RequestContextHolder.class);
        rchMock.when(RequestContextHolder::getRequestAttributes).thenReturn(requestAttributes);
        when(requestAttributes.getRequest()).thenReturn(request);
    }

    @AfterEach
    void tearDownRequestContext() {
        rchMock.close();
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

    private User makeUser(Long id, String roleName, UserStatus status) {
        Role role = new Role();
        role.setRoleId(1L);
        role.setRoleName(roleName);

        User u = new User();
        u.setUserId(id);
        u.setEmail("user" + id + "@test.com");
        u.setFullName("User " + id);
        u.setStatus(status);
        u.getRoles().add(role);
        return u;
    }

    private void stubHeader(String value) {
        when(request.getHeader(AppConstants.USER_ID_HEADER)).thenReturn(value);
    }

    // ─── currentUser() ────────────────────────────────────────────────────────

    @Nested
    @DisplayName("currentUser()")
    class CurrentUser {

        @Test
        @DisplayName("returns active user when header is valid")
        void returnsActiveUser() {
            stubHeader("1");
            User user = makeUser(1L, AppConstants.ROLE_EMPLOYEE, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(1L)).thenReturn(Optional.of(user));

            User result = currentUserService.currentUser();
            assertThat(result).isEqualTo(user);
        }

        @Test
        @DisplayName("throws UnauthorizedException when header is missing")
        void throwsWhenHeaderMissing() {
            stubHeader(null);
            assertThatThrownBy(() -> currentUserService.currentUser())
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Missing required header");
        }

        @Test
        @DisplayName("throws UnauthorizedException when header is blank")
        void throwsWhenHeaderBlank() {
            stubHeader("   ");
            assertThatThrownBy(() -> currentUserService.currentUser())
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Missing required header");
        }

        @Test
        @DisplayName("throws UnauthorizedException when header is not a number")
        void throwsWhenHeaderNotNumeric() {
            stubHeader("abc");
            assertThatThrownBy(() -> currentUserService.currentUser())
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Invalid");
        }

        @Test
        @DisplayName("throws UnauthorizedException when user ID not found in DB")
        void throwsWhenUserNotFound() {
            stubHeader("999");
            when(userRepository.findWithRolesById(999L)).thenReturn(Optional.empty());
            assertThatThrownBy(() -> currentUserService.currentUser())
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("User not found");
        }

        @Test
        @DisplayName("throws UnauthorizedException when user is INACTIVE")
        void throwsWhenUserInactive() {
            stubHeader("2");
            User inactiveUser = makeUser(2L, AppConstants.ROLE_EMPLOYEE, UserStatus.INACTIVE);
            when(userRepository.findWithRolesById(2L)).thenReturn(Optional.of(inactiveUser));
            assertThatThrownBy(() -> currentUserService.currentUser())
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("not active");
        }

        @Test
        @DisplayName("throws UnauthorizedException when user is SUSPENDED")
        void throwsWhenUserSuspended() {
            stubHeader("3");
            User suspendedUser = makeUser(3L, AppConstants.ROLE_EMPLOYEE, UserStatus.SUSPENDED);
            when(userRepository.findWithRolesById(3L)).thenReturn(Optional.of(suspendedUser));
            assertThatThrownBy(() -> currentUserService.currentUser())
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("not active");
        }

        @Test
        @DisplayName("strips whitespace from header value")
        void stripsWhitespaceFromHeader() {
            stubHeader("  5  ");
            User user = makeUser(5L, AppConstants.ROLE_ADMIN, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(5L)).thenReturn(Optional.of(user));
            User result = currentUserService.currentUser();
            assertThat(result.getUserId()).isEqualTo(5L);
        }
    }

    // ─── hasAnyRole() ─────────────────────────────────────────────────────────

    @Nested
    @DisplayName("hasAnyRole()")
    class HasAnyRole {

        @Test
        @DisplayName("returns true when user has matching role")
        void returnsTrueForMatchingRole() {
            stubHeader("1");
            User user = makeUser(1L, AppConstants.ROLE_ADMIN, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(1L)).thenReturn(Optional.of(user));

            assertThat(currentUserService.hasAnyRole(AppConstants.ROLE_ADMIN)).isTrue();
        }

        @Test
        @DisplayName("returns false when user does not have any specified role")
        void returnsFalseForNoMatchingRole() {
            stubHeader("1");
            User user = makeUser(1L, AppConstants.ROLE_EMPLOYEE, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(1L)).thenReturn(Optional.of(user));

            assertThat(currentUserService.hasAnyRole(AppConstants.ROLE_ADMIN, AppConstants.ROLE_FINANCE))
                .isFalse();
        }

        @Test
        @DisplayName("returns true when user has at least one of multiple roles")
        void returnsTrueForOneOfMultipleRoles() {
            stubHeader("1");
            User user = makeUser(1L, AppConstants.ROLE_FINANCE, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(1L)).thenReturn(Optional.of(user));

            assertThat(currentUserService.hasAnyRole(AppConstants.ROLE_ADMIN, AppConstants.ROLE_FINANCE))
                .isTrue();
        }
    }

    // ─── requireAnyRole() ─────────────────────────────────────────────────────

    @Nested
    @DisplayName("requireAnyRole()")
    class RequireAnyRole {

        @Test
        @DisplayName("returns user when they have the required role")
        void returnsUserWhenRoleMatches() {
            stubHeader("1");
            User user = makeUser(1L, AppConstants.ROLE_ADMIN, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(1L)).thenReturn(Optional.of(user));

            User result = currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN);
            assertThat(result).isEqualTo(user);
        }

        @Test
        @DisplayName("throws ForbiddenException when user lacks required roles")
        void throwsForbiddenWhenRoleMissing() {
            stubHeader("1");
            User user = makeUser(1L, AppConstants.ROLE_EMPLOYEE, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(1L)).thenReturn(Optional.of(user));

            assertThatThrownBy(() -> currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN, AppConstants.ROLE_FINANCE))
                .isInstanceOf(ForbiddenException.class)
                .hasMessageContaining("Access denied");
        }
    }

    // ─── requireOwnerOrRole() ─────────────────────────────────────────────────

    @Nested
    @DisplayName("requireOwnerOrRole()")
    class RequireOwnerOrRole {

        @Test
        @DisplayName("passes when user is the owner")
        void passesForOwner() {
            stubHeader("1");
            User user = makeUser(1L, AppConstants.ROLE_EMPLOYEE, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(1L)).thenReturn(Optional.of(user));

            // Should not throw
            currentUserService.requireOwnerOrRole(1L, AppConstants.ROLE_ADMIN);
        }

        @Test
        @DisplayName("passes when user has required role even if not owner")
        void passesForRoleHolderNotOwner() {
            stubHeader("2");
            User admin = makeUser(2L, AppConstants.ROLE_ADMIN, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(2L)).thenReturn(Optional.of(admin));

            // Resource owned by user 1, but admin (user 2) has the role
            currentUserService.requireOwnerOrRole(1L, AppConstants.ROLE_ADMIN);
        }

        @Test
        @DisplayName("throws ForbiddenException when neither owner nor role holder")
        void throwsWhenNeitherOwnerNorRole() {
            stubHeader("5");
            User user = makeUser(5L, AppConstants.ROLE_EMPLOYEE, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(5L)).thenReturn(Optional.of(user));

            assertThatThrownBy(() -> currentUserService.requireOwnerOrRole(1L, AppConstants.ROLE_ADMIN))
                .isInstanceOf(ForbiddenException.class)
                .hasMessageContaining("Access denied");
        }
    }

    // ─── requireOwner() ───────────────────────────────────────────────────────

    @Nested
    @DisplayName("requireOwner()")
    class RequireOwner {

        @Test
        @DisplayName("passes when user is the owner")
        void passesForOwner() {
            stubHeader("1");
            User user = makeUser(1L, AppConstants.ROLE_EMPLOYEE, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(1L)).thenReturn(Optional.of(user));

            currentUserService.requireOwner(1L);
        }

        @Test
        @DisplayName("throws ForbiddenException for non-owner even with admin role")
        void throwsForNonOwner() {
            stubHeader("2");
            User admin = makeUser(2L, AppConstants.ROLE_ADMIN, UserStatus.ACTIVE);
            when(userRepository.findWithRolesById(2L)).thenReturn(Optional.of(admin));

            // requireOwner is strictly owner-only — no role bypass
            assertThatThrownBy(() -> currentUserService.requireOwner(1L))
                .isInstanceOf(ForbiddenException.class)
                .hasMessageContaining("Only the owner");
        }
    }
}

