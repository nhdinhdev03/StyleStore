package com.shopethethao.utils;

import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.UserHistoryService;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Shared structured audit log formatter ensuring uniform attribution (who, role),
 * page/module scope, operation type (Thêm mới / Chỉnh sửa / Xóa / Khôi phục...),
 * target object, and before -> after attribute diffs within SQL NVARCHAR(1000).
 */
public final class AuditLogBuilder {

    private static final int SAFE_MAX_NOTE_LENGTH = 960;

    private AuditLogBuilder() {
    }

    public static String resolveActorRoleLabel() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null) {
            return "Hệ thống";
        }
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (isAdmin) return "Quản trị viên";
        boolean isManager = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_MANAGER".equals(a.getAuthority()));
        if (isManager) return "Quản lý vận hành";
        boolean isStaff = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_STAFF".equals(a.getAuthority()));
        if (isStaff) return "Nhân viên";
        return "Người dùng";
    }

    public static String resolveActorId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())) {
            return auth.getName();
        }
        return null;
    }

    public static String kv(String key, Object value) {
        return "- " + key + ": " + sanitizeValue(value, 140);
    }

    public static String diff(String field, Object oldVal, Object newVal) {
        return "+ " + field + ": '" + sanitizeValue(oldVal, 65) + "' -> '" + sanitizeValue(newVal, 65) + "'";
    }

    public static String formatMoney(BigDecimal value) {
        if (value == null) return "0₫";
        DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.forLanguageTag("vi-VN"));
        symbols.setGroupingSeparator('.');
        DecimalFormat df = new DecimalFormat("#,##0", symbols);
        return df.format(value) + "₫";
    }

    public static String sanitizeValue(Object val, int maxLen) {
        if (val == null) return "Trống";
        String str = String.valueOf(val).replaceAll("\\s+", " ").trim();
        if (str.isEmpty()) return "Trống";
        if (str.length() <= maxLen) return str;
        return str.substring(0, Math.max(1, maxLen - 3)) + "...";
    }

    public static String format(
            String headline,
            String pageName,
            String operation,
            String targetLabel,
            List<String> metadataLines,
            List<String> diffLines) {
        StringBuilder sb = new StringBuilder();
        sb.append(headline != null && !headline.isBlank() ? headline.trim() : "Thao tác hệ thống");
        sb.append("\nChi tiết:");
        if (pageName != null && !pageName.isBlank()) {
            sb.append("\n- Trang: ").append(pageName.trim());
        }
        if (operation != null && !operation.isBlank()) {
            sb.append("\n- Thao tác: ").append(operation.trim());
        }
        if (targetLabel != null && !targetLabel.isBlank()) {
            sb.append("\n- Đối tượng: ").append(sanitizeValue(targetLabel, 120));
        }
        if (metadataLines != null) {
            for (String line : metadataLines) {
                if (line != null && !line.isBlank()) {
                    appendBounded(sb, "\n" + line.trim());
                }
            }
        }
        if (diffLines != null && !diffLines.isEmpty()) {
            appendBounded(sb, "\n- Thuộc tính thay đổi:");
            for (String line : diffLines) {
                if (line != null && !line.isBlank()) {
                    appendBounded(sb, "\n  " + line.trim());
                }
            }
        }
        return sb.toString();
    }

    private static void appendBounded(StringBuilder sb, String line) {
        if (sb.length() >= SAFE_MAX_NOTE_LENGTH) {
            return;
        }
        if (sb.length() + line.length() <= SAFE_MAX_NOTE_LENGTH) {
            sb.append(line);
        } else {
            int remaining = SAFE_MAX_NOTE_LENGTH - sb.length();
            if (remaining > 8) {
                sb.append(line, 0, remaining - 3).append("...");
            }
        }
    }

    public static void logSafely(
            UserHistoryService userHistoryService,
            HttpServletRequest request,
            UserActionType actionType,
            String headline,
            String pageName,
            String operation,
            String targetLabel,
            List<String> metadataLines,
            List<String> diffLines) {
        logSafely(userHistoryService, resolveActorId(), request, actionType,
                headline, pageName, operation, targetLabel, metadataLines, diffLines, 1);
    }

    public static void logSafely(
            UserHistoryService userHistoryService,
            String actorId,
            HttpServletRequest request,
            UserActionType actionType,
            String headline,
            String pageName,
            String operation,
            String targetLabel,
            List<String> metadataLines,
            List<String> diffLines,
            int status) {
        if (userHistoryService == null || actorId == null || actorId.isBlank()) {
            return;
        }
        String note = format(headline, pageName, operation, targetLabel, metadataLines, diffLines);
        String ip = request != null ? request.getRemoteAddr() : "unknown";
        String ua = request != null ? request.getHeader("User-Agent") : "unknown";
        userHistoryService.logUserActionSafely(actorId, actionType, note, ip, ua, status);
    }

    public static boolean differs(Object a, Object b) {
        return !Objects.equals(a, b);
    }
}
