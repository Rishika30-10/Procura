package com.example.enterpriseprocurement.mapper;

import com.example.enterpriseprocurement.dto.response.DepartmentSummary;
import com.example.enterpriseprocurement.dto.response.UserResponse;
import com.example.enterpriseprocurement.dto.response.UserSummary;
import com.example.enterpriseprocurement.entity.User;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class UserMapper {

    public UserResponse toResponse(User user) {
        List<String> roleNames = user.getRoles().stream()
            .map(r -> r.getRoleName())
            .sorted()
            .toList();
        DepartmentSummary deptSummary = user.getDepartment() != null
            ? new DepartmentSummary(user.getDepartment().getDepartmentId(), user.getDepartment().getName())
            : null;
        UserSummary managerSummary = user.getManager() != null
            ? new UserSummary(user.getManager().getUserId(), user.getManager().getFullName(),
                user.getManager().getEmail())
            : null;
        return new UserResponse(
            user.getUserId(), user.getEmail(), user.getFullName(), user.getStatus(),
            deptSummary, managerSummary, roleNames, user.getCreatedAt(), user.getUpdatedAt()
        );
    }

    public UserSummary toSummary(User user) {
        if (user == null) return null;
        return new UserSummary(user.getUserId(), user.getFullName(), user.getEmail());
    }
}
