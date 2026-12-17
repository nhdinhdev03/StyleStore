package com.shopethethao.service;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.shopethethao.dto.UserHistoryDTO;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.modules.userHistory.UserHistory;
import com.shopethethao.modules.userHistory.UserHistoryDAO;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class UserHistoryService {

    public static final String AUDIT_LOGGED_REQUEST_ATTR = "STYLESTORE_AUDIT_LOGGED";

    private static final int MAX_STREAM_ITEMS = 100;
    private static final int MAX_LIST_ITEMS = 1000;
    private static final int MAX_NOTE_LENGTH = 1000;
    private static final int MAX_DEVICE_LENGTH = 200;
    private static final int MAX_IP_LENGTH = 45;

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
            Optional<Account> accountOpt = accountDAO.findById(userId.trim());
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
                Map<String, List<UserHistoryDTO>> data = Collections.singletonMap("content",
                        getLatestAuthActivities());
                sseService.notifyAuthActivity(data);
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
        List<UserHistory> histories = includeSystemActions
                ? userHistoryDAO.findAllWithAccountOrderByDateDesc()
                : userHistoryDAO.findByActionTypeInWithAccountOrderByDateDesc(UserActionType.AUTH_ACTION_TYPES);
        return histories.stream()
                .limit(MAX_LIST_ITEMS)
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Optional<UserHistoryDTO> getHistoryById(Long historyId, boolean canAccessSystemActions) {
        Optional<UserHistory> opt = userHistoryDAO.findByIdWithAccount(historyId);
        if (opt.isEmpty()) {
            return Optional.empty();
        }
        UserHistory history = opt.get();
        if (!canAccessSystemActions && history.getActionType() != null && !history.getActionType().isAuthAction()) {
            throw new AccessDeniedException("Bạn chỉ có quyền xem lịch sử đăng nhập.");
        }
        return Optional.of(convertToDTO(history));
    }

    @Transactional(readOnly = true)
    public List<UserHistoryDTO> getLatestAuthActivities() {
        try {
            Pageable pageable = PageRequest.of(0, MAX_STREAM_ITEMS, Sort.by(Sort.Direction.DESC, "historyDateTime"));
            return userHistoryDAO.findByActionTypeIn(UserActionType.AUTH_ACTION_TYPES, pageable)
                    .stream()
                    .map(this::convertToDTO)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            log.error("Error fetching latest auth activities: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    @Transactional(readOnly = true)
    public List<UserHistoryDTO> getLatestAdminActivities() {
        try {
            Pageable pageable = PageRequest.of(0, MAX_STREAM_ITEMS, Sort.by(Sort.Direction.DESC, "historyDateTime"));
            return userHistoryDAO.findByActionTypeNotIn(UserActionType.AUTH_ACTION_TYPES, pageable)
                    .stream()
                    .map(this::convertToDTO)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            log.error("Error fetching latest admin activities: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    public void sendInitialAuthActivitiesToEmitter(SseEmitter emitter) {
        try {
            Map<String, List<UserHistoryDTO>> data = Collections.singletonMap("content", getLatestAuthActivities());
            emitter.send(SseEmitter.event()
                    .name("AUTH_ACTIVITY")
                    .data(data)
                    .id(String.valueOf(System.currentTimeMillis())));
        } catch (IOException e) {
            log.debug("Failed to send initial auth activities to emitter: {}", e.getMessage());
        }
    }

    public void sendInitialAdminActivitiesToEmitter(SseEmitter emitter) {
        try {
            Map<String, List<UserHistoryDTO>> data = Collections.singletonMap("content", getLatestAdminActivities());
            emitter.send(SseEmitter.event()
                    .name("ADMIN_ACTIVITY")
                    .data(data)
                    .id(String.valueOf(System.currentTimeMillis())));
        } catch (IOException e) {
            log.debug("Failed to send initial admin activities to emitter: {}", e.getMessage());
        }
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
        return markAsRead(historyId, true);
    }

    @Transactional
    public boolean markAsRead(Long historyId, boolean canAccessSystemActions) {
        Optional<UserHistory> optionalHistory = userHistoryDAO.findById(historyId);
        if (optionalHistory.isEmpty()) {
            return false;
        }
        UserHistory history = optionalHistory.get();
        if (!canAccessSystemActions && history.getActionType() != null && !history.getActionType().isAuthAction()) {
            throw new AccessDeniedException("Bạn không có quyền thao tác trên nhật ký hệ thống.");
        }
        history.setReadStatus(1);
        userHistoryDAO.save(history);
        return true;
    }

    @Transactional
    public void markAllAuthAsRead() {
        List<UserHistory> histories = userHistoryDAO.findByActionTypeInAndReadStatus(
                UserActionType.AUTH_ACTION_TYPES, 0);
        for (UserHistory history : histories) {
            history.setReadStatus(1);
        }

        if (!histories.isEmpty()) {
            userHistoryDAO.saveAll(histories);
            Map<String, List<UserHistoryDTO>> data = Collections.singletonMap("content", getLatestAuthActivities());
            sseService.notifyAuthActivity(data);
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
        return getUnreadCounts(true);
    }

    @Transactional(readOnly = true)
    public Map<String, Integer> getUnreadCounts(boolean includeSystemActions) {
        Map<String, Integer> counts = new HashMap<>();
        int authCount = userHistoryDAO.countByActionTypeInAndReadStatus(UserActionType.AUTH_ACTION_TYPES, 0);
        int adminCount = includeSystemActions
                ? userHistoryDAO.countByActionTypeNotInAndReadStatus(UserActionType.AUTH_ACTION_TYPES, 0)
                : 0;

        counts.put("authCount", authCount);
        counts.put("adminCount", adminCount);
        counts.put("totalCount", authCount + adminCount);
        return counts;
    }

    private UserHistoryDTO convertToDTO(UserHistory history) {
        if (history == null) {
            return null;
        }
        UserHistoryDTO dto = new UserHistoryDTO();
        dto.setIdHistory(history.getIdHistory());
        dto.setUserId(history.getUserId());
        dto.setUsername(history.getUsername());
        dto.setUserRole(history.getUserRole());
        dto.setActionType(history.getActionType());
        dto.setNote(history.getNote());
        dto.setIpAddress(history.getIpAddress());
        dto.setDeviceInfo(history.getDeviceInfo());
        dto.setHistoryDateTime(history.getHistoryDateTime());
        dto.setStatus(history.getStatus());
        dto.setReadStatus(history.getReadStatus());
        return dto;
    }
}
