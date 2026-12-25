package com.shopethethao.service;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.shopethethao.dto.UserHistoryDTO;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.role.Role;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.modules.userHistory.UserHistory;
import com.shopethethao.modules.userHistory.UserHistoryDAO;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class UserHistoryService {

    public static final String AUDIT_LOGGED_REQUEST_ATTR = "STYLESTORE_AUDIT_LOGGED";

    public static final int ROLE_LEVEL_USER = 1;
    public static final int ROLE_LEVEL_STAFF = 2;
    public static final int ROLE_LEVEL_MANAGER = 3;
    public static final int ROLE_LEVEL_ADMIN = 4;

    private static final Pattern NOTE_ROLE_PATTERN = Pattern.compile(
            "(?i)(?:vai\\s*trò\\s*:\\s*([^\\r\\n—]+)|^\\s*(ADMIN|MANAGER|STAFF|USER)\\s*:)");

    private static final int MAX_STREAM_ITEMS = 100;
    private static final int MAX_LIST_ITEMS = 1000;
    private static final int MAX_NOTE_LENGTH = 1000;
    private static final int MAX_DEVICE_LENGTH = 200;
    private static final int MAX_IP_LENGTH = 45;

    public record ViewerContext(String userId, int roleLevel) {
        public boolean isAdmin() {
            return roleLevel >= ROLE_LEVEL_ADMIN;
        }

        public static ViewerContext admin(String userId) {
            return new ViewerContext(userId, ROLE_LEVEL_ADMIN);
        }

        public static ViewerContext of(String userId, Collection<? extends GrantedAuthority> authorities) {
            int maxLevel = ROLE_LEVEL_USER;
            if (authorities != null) {
                for (GrantedAuthority authority : authorities) {
                    if (authority != null && authority.getAuthority() != null) {
                        maxLevel = Math.max(maxLevel, resolveRoleLevel(authority.getAuthority()));
                    }
                }
            }
            return new ViewerContext(userId, maxLevel);
        }
    }

    public static int resolveRoleLevel(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            return ROLE_LEVEL_USER;
        }
        String normalized = rawRole.trim().toUpperCase(Locale.ROOT);
        if (normalized.startsWith("ROLE_")) {
            normalized = normalized.substring(5);
        }
        if (normalized.contains("ADMIN")) {
            return ROLE_LEVEL_ADMIN;
        }
        if (normalized.contains("MANAGER")) {
            return ROLE_LEVEL_MANAGER;
        }
        if (normalized.contains("STAFF") || normalized.contains("SUPPLIER")
                || normalized.contains("SELLER") || normalized.contains("SUPPORT")
                || normalized.contains("MARKETING")) {
            return ROLE_LEVEL_STAFF;
        }
        return ROLE_LEVEL_USER;
    }

    public static String resolveHighestRoleName(Account account) {
        if (account == null || account.getRoles() == null || account.getRoles().isEmpty()) {
            return "USER";
        }
        String highest = "USER";
        int highestLevel = 0;
        for (Role role : account.getRoles()) {
            if (role == null || role.getName() == null) {
                continue;
            }
            String name = role.getName().name();
            int level = resolveRoleLevel(name);
            if (level > highestLevel) {
                highestLevel = level;
                highest = name;
            }
        }
        return highest;
    }

    private int resolveNoteRoleLevel(String note) {
        if (note == null || note.isBlank()) {
            return 0;
        }
        Matcher matcher = NOTE_ROLE_PATTERN.matcher(note);
        int maxFound = 0;
        while (matcher.find()) {
            String segment = matcher.group(1) != null ? matcher.group(1) : matcher.group(2);
            if (segment != null && !segment.isBlank()) {
                for (String token : segment.split("[,;/|()\\s]+")) {
                    if (!token.isBlank()) {
                        String upper = token.trim().toUpperCase(Locale.ROOT);
                        if ("ADMIN".equals(upper) || "ROLE_ADMIN".equals(upper)) {
                            maxFound = Math.max(maxFound, ROLE_LEVEL_ADMIN);
                        } else if ("MANAGER".equals(upper) || "ROLE_MANAGER".equals(upper)) {
                            maxFound = Math.max(maxFound, ROLE_LEVEL_MANAGER);
                        } else if ("STAFF".equals(upper) || "ROLE_STAFF".equals(upper)) {
                            maxFound = Math.max(maxFound, ROLE_LEVEL_STAFF);
                        } else if ("USER".equals(upper) || "ROLE_USER".equals(upper)) {
                            maxFound = Math.max(maxFound, ROLE_LEVEL_USER);
                        }
                    }
                }
            }
        }
        return maxFound;
    }

    public int resolveRecordRoleLevel(UserHistory history) {
        if (history == null) {
            return ROLE_LEVEL_USER;
        }
        // Prefer immutable actorRoleLevel captured at write time (prevents fullname regex spoofing)
        if (history.getActorRoleLevel() != null && history.getActorRoleLevel() > 0) {
            return history.getActorRoleLevel();
        }
        int accountLevel = ROLE_LEVEL_USER;
        Account acc = history.getAccount();
        if (acc != null && acc.getRoles() != null && !acc.getRoles().isEmpty()) {
            for (Role role : acc.getRoles()) {
                if (role != null && role.getName() != null) {
                    accountLevel = Math.max(accountLevel, resolveRoleLevel(role.getName().name()));
                }
            }
        }
        // Legacy pre-v2 rows (actorRoleLevel == null): fall back to note role label for historical demoted-admin safety
        return Math.max(accountLevel, resolveNoteRoleLevel(history.getNote()));
    }

    /**
     * Phân quyền xem nhật ký theo cấp bậc vai trò thực tế:
     * - ADMIN (4): Xem toàn bộ nhật ký thao tác hệ thống & lịch sử đăng nhập của mọi vai trò.
     * - MANAGER (3): Chỉ xem lịch sử đăng nhập/đăng xuất của chính mình, STAFF và USER (ẩn hoàn toàn ADMIN, MANAGER khác & thao tác hệ thống).
     * - STAFF (2): Chỉ xem lịch sử đăng nhập/đăng xuất của chính mình và USER (ẩn hoàn toàn ADMIN, MANAGER, STAFF khác & thao tác hệ thống).
     */
    public boolean canViewerSee(UserHistory history, ViewerContext viewer) {
        if (history == null || viewer == null) {
            return false;
        }
        if (viewer.isAdmin()) {
            return true;
        }
        // Fail-closed: non-admin roles can ONLY view explicit auth actions
        if (history.getActionType() == null || !history.getActionType().isAuthAction()) {
            return false;
        }

        int targetLevel = resolveRecordRoleLevel(history);
        boolean isSelf = viewer.userId() != null
                && !viewer.userId().isBlank()
                && viewer.userId().equalsIgnoreCase(history.getUserId());

        if (isSelf) {
            // Even for own account, do not expose historical higher-role entries if demoted
            return targetLevel <= viewer.roleLevel();
        }
        // Other accounts: strictly lower role level only (blocks higher roles and same-rank peers)
        return targetLevel < viewer.roleLevel();
    }

    @Autowired
    private UserHistoryDAO userHistoryDAO;

    @Autowired
    private AccountDAO accountDAO;

    @Autowired
    private UserHistorySSEService sseService;

    @Transactional
    public void logUserAction(String userId, UserActionType actionType, String note, String ipAddress,
            String deviceInfo) {
        logUserAction(userId, actionType, note, ipAddress, deviceInfo, 1);
    }

    @Transactional
    public void logUserAction(String userId, UserActionType actionType, String note, String ipAddress,
            String deviceInfo, int status) {
        if (userId == null || userId.trim().isEmpty()) {
            log.warn("Skipped user action logging - userId is null or empty");
            return;
        }
        UserActionType safeAction = actionType != null ? actionType : UserActionType.SYSTEM_ACTION;

        try {
            Optional<Account> accountOpt = accountDAO.findByIdWithRoles(userId.trim());
            if (accountOpt.isEmpty()) {
                log.warn("Skipped user action logging - userId: {} not found", userId);
                return;
            }

            UserHistory history = createUserHistory(
                    accountOpt.get(),
                    safeAction,
                    truncate(note, MAX_NOTE_LENGTH),
                    truncate(normalizeIpAddress(ipAddress), MAX_IP_LENGTH),
                    truncate(deviceInfo != null ? deviceInfo : "unknown", MAX_DEVICE_LENGTH),
                    status);
            userHistoryDAO.save(history);
            markCurrentRequestAudited();
            notifyClientsOfActivityChange(safeAction);

            log.info("User action logged - userId: {}, action: {}, status: {}, ip: {}",
                    userId, safeAction, status, history.getIpAddress());
        } catch (Exception e) {
            log.error("User action logging failed - userId: {}, action: {}, error: {}",
                    userId, safeAction, e.getMessage());
        }
    }

    public void logUserActionSafely(String userId, UserActionType actionType, String note, String ipAddress,
            String deviceInfo, int status) {
        try {
            logUserAction(userId, actionType, note, ipAddress, deviceInfo, status);
        } catch (Exception e) {
            log.error("Safe audit log suppressed error for user {} / {}: {}", userId, actionType, e.getMessage());
        }
    }

    private void markCurrentRequestAudited() {
        try {
            RequestAttributes attrs = RequestContextHolder.getRequestAttributes();
            if (attrs != null) {
                attrs.setAttribute(AUDIT_LOGGED_REQUEST_ATTR, Boolean.TRUE, RequestAttributes.SCOPE_REQUEST);
            }
        } catch (Exception ignored) {
            // Outside HTTP request scope (e.g. async/test)
        }
    }

    private UserHistory createUserHistory(Account account, UserActionType actionType,
            String note, String ipAddress, String deviceInfo, int status) {
        UserHistory history = new UserHistory();
        history.setAccount(account);
        history.setActionType(actionType);
        history.setNote(note);
        history.setIpAddress(ipAddress);
        history.setDeviceInfo(deviceInfo);
        history.setHistoryDateTime(LocalDateTime.now());
        history.setStatus(status);
        history.setReadStatus(0);
        int level = ROLE_LEVEL_USER;
        if (account != null && account.getRoles() != null) {
            for (Role role : account.getRoles()) {
                if (role != null && role.getName() != null) {
                    level = Math.max(level, resolveRoleLevel(role.getName().name()));
                }
            }
        }
        history.setActorRoleLevel(level);
        return history;
    }

    private String normalizeIpAddress(String ipAddress) {
        if ("0:0:0:0:0:0:0:1".equals(ipAddress) || "::1".equals(ipAddress)) {
            return "127.0.0.1";
        }
        return ipAddress != null && !ipAddress.isBlank() ? ipAddress.trim() : "unknown";
    }

    private String truncate(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        return value.length() <= maxLength ? value : value.substring(0, maxLength - 3) + "...";
    }

    private void notifyClientsOfActivityChange(UserActionType actionType) {
        if (sseService == null) {
            return;
        }
        try {
            if (actionType.isAuthAction()) {
                // VULN-M05 FIX: Bounded ID pagination instead of full-table scan on every login/failed-login
                List<Long> latestIds = userHistoryDAO.findLatestIdsByActionTypeIn(
                        UserActionType.AUTH_ACTION_TYPES,
                        PageRequest.of(0, MAX_STREAM_ITEMS * 3));
                List<UserHistory> rawAuth = latestIds.isEmpty()
                        ? Collections.emptyList()
                        : userHistoryDAO.findByIdsWithAccountOrderByDateDesc(latestIds);
                sseService.notifyAuthActivityPerSubscriber(sub -> {
                    ViewerContext viewer = new ViewerContext(sub.viewerUserId(), sub.viewerRoleLevel());
                    List<UserHistoryDTO> scoped = rawAuth.stream()
                            .filter(h -> canViewerSee(h, viewer))
                            .limit(MAX_STREAM_ITEMS)
                            .map(h -> convertToDTO(h, viewer))
                            .collect(Collectors.toList());
                    return Collections.singletonMap("content", scoped);
                });
            } else {
                Map<String, List<UserHistoryDTO>> data = Collections.singletonMap("content",
                        getLatestAdminActivities());
                sseService.notifyAdminActivity(data);
            }
        } catch (Exception e) {
            log.warn("Activity notification failed for action: {}, error: {}", actionType, e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<UserHistoryDTO> getAllHistories(boolean includeSystemActions) {
        ViewerContext viewer = includeSystemActions
                ? ViewerContext.admin(null)
                : new ViewerContext(null, ROLE_LEVEL_STAFF);
        return getAllHistories(viewer);
    }

    @Transactional(readOnly = true)
    public List<UserHistoryDTO> getAllHistories(ViewerContext viewer) {
        if (viewer == null) {
            return Collections.emptyList();
        }
        // Push limit to SQL Server via ID-only pagination so large tables never load into JVM RAM.
        int fetchWindow = viewer.isAdmin() ? MAX_LIST_ITEMS : MAX_LIST_ITEMS * 2;
        Pageable pageable = PageRequest.of(0, fetchWindow);
        List<Long> ids = viewer.isAdmin()
                ? userHistoryDAO.findLatestIds(pageable)
                : userHistoryDAO.findLatestIdsByActionTypeIn(UserActionType.AUTH_ACTION_TYPES, pageable);
        if (ids.isEmpty()) {
            return Collections.emptyList();
        }
        return userHistoryDAO.findByIdsWithAccountOrderByDateDesc(ids).stream()
                .filter(h -> canViewerSee(h, viewer))
                .limit(MAX_LIST_ITEMS)
                .map(h -> convertToDTO(h, viewer))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Optional<UserHistoryDTO> getHistoryById(Long historyId, boolean canAccessSystemActions) {
        ViewerContext viewer = canAccessSystemActions
                ? ViewerContext.admin(null)
                : new ViewerContext(null, ROLE_LEVEL_STAFF);
        return getHistoryById(historyId, viewer);
    }

    @Transactional(readOnly = true)
    public Optional<UserHistoryDTO> getHistoryById(Long historyId, ViewerContext viewer) {
        Optional<UserHistory> opt = userHistoryDAO.findByIdWithAccount(historyId);
        if (opt.isEmpty()) {
            return Optional.empty();
        }
        UserHistory history = opt.get();
        if (!canViewerSee(history, viewer)) {
            throw new AccessDeniedException(
                    "Bạn không có quyền xem bản ghi nhật ký này theo cấp bậc vai trò hiện tại.");
        }
        return Optional.of(convertToDTO(history, viewer));
    }

    @Transactional(readOnly = true)
    public List<UserHistoryDTO> getLatestAuthActivities() {
        return getLatestAuthActivities(ViewerContext.admin(null));
    }

    @Transactional(readOnly = true)
    public List<UserHistoryDTO> getLatestAuthActivities(ViewerContext viewer) {
        try {
            if (viewer == null) {
                return Collections.emptyList();
            }
            List<Long> ids = userHistoryDAO.findLatestIdsByActionTypeIn(
                    UserActionType.AUTH_ACTION_TYPES,
                    PageRequest.of(0, MAX_STREAM_ITEMS * 3));
            if (ids.isEmpty()) {
                return Collections.emptyList();
            }
            return userHistoryDAO.findByIdsWithAccountOrderByDateDesc(ids)
                    .stream()
                    .filter(h -> canViewerSee(h, viewer))
                    .limit(MAX_STREAM_ITEMS)
                    .map(h -> convertToDTO(h, viewer))
                    .collect(Collectors.toList());
        } catch (Exception e) {
            log.error("Error fetching latest auth activities: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    @Transactional(readOnly = true)
    public List<UserHistoryDTO> getLatestAdminActivities() {
        try {
            List<Long> ids = userHistoryDAO.findLatestIdsByActionTypeNotIn(
                    UserActionType.AUTH_ACTION_TYPES,
                    PageRequest.of(0, MAX_STREAM_ITEMS));
            if (ids.isEmpty()) {
                return Collections.emptyList();
            }
            return userHistoryDAO.findByIdsWithAccountOrderByDateDesc(ids)
                    .stream()
                    .limit(MAX_STREAM_ITEMS)
                    .map(this::convertToDTO)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            log.error("Error fetching latest admin activities: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    @Transactional(readOnly = true)
    public void sendInitialAuthActivitiesToEmitter(SseEmitter emitter) {
        sendInitialAuthActivitiesToEmitter(emitter, ViewerContext.admin(null));
    }

    @Transactional(readOnly = true)
    public void sendInitialAuthActivitiesToEmitter(SseEmitter emitter, ViewerContext viewer) {
        Map<String, List<UserHistoryDTO>> data = Collections.singletonMap(
                "content", getLatestAuthActivities(viewer));
        sseService.sendEventSafely(
                emitter, "AUTH_ACTIVITY", data, String.valueOf(System.currentTimeMillis()));
    }

    @Transactional(readOnly = true)
    public void sendInitialAdminActivitiesToEmitter(SseEmitter emitter) {
        Map<String, List<UserHistoryDTO>> data = Collections.singletonMap("content", getLatestAdminActivities());
        sseService.sendEventSafely(
                emitter, "ADMIN_ACTIVITY", data, String.valueOf(System.currentTimeMillis()));
    }

    @Transactional(readOnly = true)
    public List<UserHistoryDTO> getHistoryByDateRange(LocalDateTime startDate, LocalDateTime endDate) {
        return userHistoryDAO.findByDateRange(startDate, endDate)
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<UserHistoryDTO> getHistoryWithFilters(
            UserActionType actionType,
            LocalDateTime startDate,
            LocalDateTime endDate,
            String userId,
            Pageable pageable) {
        return userHistoryDAO.findWithFilters(actionType, startDate, endDate, userId, pageable)
                .map(this::convertToDTO);
    }

    @Transactional(readOnly = true)
    public List<UserHistoryDTO> getUserHistoryByDateRange(String userId, LocalDateTime startDate,
            LocalDateTime endDate) {
        return userHistoryDAO.findByDateRange(startDate, endDate).stream()
                .filter(history -> userId.equals(history.getUserId()))
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Map<UserActionType, Long> getActionStatistics(LocalDateTime startDate, LocalDateTime endDate) {
        List<UserHistory> histories = userHistoryDAO.findByDateRange(startDate, endDate);
        return histories.stream()
                .collect(Collectors.groupingBy(
                        UserHistory::getActionType,
                        Collectors.counting()));
    }

    @Transactional
    public void markNotificationsAsRead(String userId) {
        List<UserHistory> histories = userHistoryDAO.findByUserIdAndReadStatus(userId, 0);
        for (UserHistory history : histories) {
            history.setReadStatus(1);
        }
        userHistoryDAO.saveAll(histories);
    }

    @Transactional
    public boolean markAsRead(Long historyId) {
        return markAsRead(historyId, ViewerContext.admin(null));
    }

    @Transactional
    public boolean markAsRead(Long historyId, boolean canAccessSystemActions) {
        ViewerContext viewer = canAccessSystemActions
                ? ViewerContext.admin(null)
                : new ViewerContext(null, ROLE_LEVEL_STAFF);
        return markAsRead(historyId, viewer);
    }

    @Transactional
    public boolean markAsRead(Long historyId, ViewerContext viewer) {
        Optional<UserHistory> optionalHistory = userHistoryDAO.findByIdWithAccount(historyId);
        if (optionalHistory.isEmpty()) {
            return false;
        }
        UserHistory history = optionalHistory.get();
        if (!canViewerSee(history, viewer)) {
            throw new AccessDeniedException("Bạn không có quyền thao tác trên bản ghi nhật ký này.");
        }
        history.setReadStatus(1);
        userHistoryDAO.save(history);
        return true;
    }

    @Transactional
    public void markAllAuthAsRead() {
        markAllAuthAsRead(ViewerContext.admin(null));
    }

    @Transactional
    public void markAllAuthAsRead(ViewerContext viewer) {
        List<UserHistory> unreadAuth = userHistoryDAO.findByActionTypeInAndReadStatusWithAccount(
                UserActionType.AUTH_ACTION_TYPES, 0);
        List<UserHistory> allowed = unreadAuth.stream()
                .filter(h -> canViewerSee(h, viewer))
                .collect(Collectors.toList());
        for (UserHistory history : allowed) {
            history.setReadStatus(1);
        }

        if (!allowed.isEmpty()) {
            userHistoryDAO.saveAll(allowed);
            notifyClientsOfActivityChange(UserActionType.LOGIN);
        }
    }

    @Transactional
    public void markAllAdminAsRead() {
        List<UserHistory> histories = userHistoryDAO.findByActionTypeNotInAndReadStatus(
                UserActionType.AUTH_ACTION_TYPES, 0);
        for (UserHistory history : histories) {
            history.setReadStatus(1);
        }

        if (!histories.isEmpty()) {
            userHistoryDAO.saveAll(histories);
            Map<String, List<UserHistoryDTO>> data = Collections.singletonMap("content", getLatestAdminActivities());
            sseService.notifyAdminActivity(data);
        }
    }

    @Transactional(readOnly = true)
    public Map<String, Integer> getUnreadCounts() {
        return getUnreadCounts(ViewerContext.admin(null));
    }

    @Transactional(readOnly = true)
    public Map<String, Integer> getUnreadCounts(boolean includeSystemActions) {
        ViewerContext viewer = includeSystemActions
                ? ViewerContext.admin(null)
                : new ViewerContext(null, ROLE_LEVEL_STAFF);
        return getUnreadCounts(viewer);
    }

    @Transactional(readOnly = true)
    public Map<String, Integer> getUnreadCounts(ViewerContext viewer) {
        Map<String, Integer> counts = new HashMap<>();
        if (viewer == null) {
            counts.put("authCount", 0);
            counts.put("adminCount", 0);
            counts.put("totalCount", 0);
            return counts;
        }
        int authCount = (int) userHistoryDAO
                .findByActionTypeInAndReadStatusWithAccount(UserActionType.AUTH_ACTION_TYPES, 0)
                .stream()
                .filter(h -> canViewerSee(h, viewer))
                .count();
        int adminCount = viewer.isAdmin()
                ? userHistoryDAO.countByActionTypeNotInAndReadStatus(UserActionType.AUTH_ACTION_TYPES, 0)
                : 0;

        counts.put("authCount", authCount);
        counts.put("adminCount", adminCount);
        counts.put("totalCount", authCount + adminCount);
        return counts;
    }

    private UserHistoryDTO convertToDTO(UserHistory history) {
        return convertToDTO(history, null);
    }

    private UserHistoryDTO convertToDTO(UserHistory history, ViewerContext viewer) {
        if (history == null) {
            return null;
        }
        boolean maskCustomerPii = viewer != null
                && viewer.roleLevel() < ROLE_LEVEL_MANAGER
                && (viewer.userId() == null || !viewer.userId().equalsIgnoreCase(history.getUserId()));

        UserHistoryDTO dto = new UserHistoryDTO();
        dto.setIdHistory(history.getIdHistory());
        dto.setUserId(history.getUserId());
        dto.setUsername(history.getUsername());
        Account acc = history.getAccount();
        if (acc != null) {
            dto.setUserEmail(maskCustomerPii ? maskEmail(acc.getEmail()) : acc.getEmail());
            dto.setUserAvatar(acc.getImage());
            dto.setUserPhone(maskCustomerPii ? maskPhone(acc.getPhone()) : acc.getPhone());
            dto.setHighestRole(resolveHighestRoleName(acc));
        } else {
            dto.setHighestRole("USER");
        }
        dto.setUserRole(history.getUserRole());
        dto.setRoleLevel(resolveRecordRoleLevel(history));
        dto.setActionType(history.getActionType());
        dto.setNote(history.getNote());
        dto.setIpAddress(maskCustomerPii ? "***" : history.getIpAddress());
        dto.setDeviceInfo(history.getDeviceInfo());
        dto.setHistoryDateTime(history.getHistoryDateTime());
        dto.setStatus(history.getStatus());
        dto.setReadStatus(history.getReadStatus());
        return dto;
    }

    private String maskEmail(String email) {
        if (email == null || !email.contains("@")) return "***";
        int at = email.indexOf('@');
        if (at <= 2) return "***" + email.substring(at);
        return email.substring(0, 2) + "***" + email.substring(at);
    }

    private String maskPhone(String phone) {
        if (phone == null || phone.length() < 4) return "***";
        return "******" + phone.substring(phone.length() - 4);
    }
}
