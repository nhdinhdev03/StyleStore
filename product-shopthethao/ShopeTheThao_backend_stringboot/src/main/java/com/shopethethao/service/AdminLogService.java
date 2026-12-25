package com.shopethethao.service;

import java.util.Locale;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.shopethethao.modules.userHistory.UserActionType;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class AdminLogService {

    @Autowired
    private UserHistoryService userHistoryService;

    public void logAdminAction(String adminUsername, HttpServletRequest request, String action,
            String modulePrefix) {
        try {
            UserActionType actionType = determineActionType(action, modulePrefix);
            int status = isFailureLog(action) ? 0 : 1;
            userHistoryService.logUserActionSafely(
                    adminUsername,
                    actionType,
                    action,
                    getClientIp(request),
                    request != null ? request.getHeader("User-Agent") : "unknown",
                    status);

            log.debug("Admin action logged - user: {}, actionType: {}, status: {}", adminUsername, actionType, status);
        } catch (Exception e) {
            log.error("Failed to log admin action - user: {}, action: {}, error: {}",
                    adminUsername, action, e.getMessage());
        }
    }

    private boolean isFailureLog(String action) {
        if (action == null) return false;
        String upper = action.toUpperCase(Locale.ROOT);
        return upper.contains("THẤT BẠI") || upper.startsWith("LỖI");
    }

    private UserActionType determineActionType(String action, String modulePrefix) {
        if (action == null || modulePrefix == null || modulePrefix.isBlank()) {
            return UserActionType.ADMIN_ACTION;
        }
        String upperPrefix = modulePrefix.trim().toUpperCase(Locale.ROOT);
        String upperAction = action.trim().toUpperCase(Locale.ROOT);
        String verbPrefix = null;

        if (upperAction.contains("XÓA") || upperAction.contains("THÙNG RÁC")) {
            verbPrefix = "DELETE_";
        } else if (upperAction.contains("CẬP NHẬT") || upperAction.contains("CHỈNH SỬA")
                || upperAction.contains("BẬT/TẮT") || upperAction.contains("THAY ĐỔI")) {
            verbPrefix = "UPDATE_";
        } else if (upperAction.contains("THÊM") || upperAction.contains("TẠO")) {
            verbPrefix = "CREATE_";
        }

        if (verbPrefix != null) {
            String candidate = verbPrefix + upperPrefix;
            try {
                return UserActionType.valueOf(candidate);
            } catch (IllegalArgumentException ignored) {
                return UserActionType.ADMIN_ACTION;
            }
        }
        return UserActionType.ADMIN_ACTION;
    }

    public String getClientIp(HttpServletRequest request) {
        return request != null ? request.getRemoteAddr() : "unknown";
    }
}
