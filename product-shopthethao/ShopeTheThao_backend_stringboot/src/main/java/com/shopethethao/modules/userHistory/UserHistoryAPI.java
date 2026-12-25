package com.shopethethao.modules.userHistory;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.auth.security.token.SseStreamTicketStore;
import com.shopethethao.auth.security.user.entity.UserDetailsImpl;
import com.shopethethao.dto.UserHistoryDTO;
import com.shopethethao.service.UserHistoryCleanupService;
import com.shopethethao.service.UserHistorySSEService;
import com.shopethethao.service.UserHistoryService;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/userhistory-sse")
public class UserHistoryAPI {

    private static final Logger logger = LoggerFactory.getLogger(UserHistoryAPI.class);

    private final UserHistoryService userHistoryService;
    private final UserHistorySSEService sseService;
    private final UserHistoryCleanupService cleanupService;
    private final SseStreamTicketStore sseStreamTicketStore;

    @Autowired
    public UserHistoryAPI(
            UserHistoryService userHistoryService,
            UserHistorySSEService sseService,
            UserHistoryCleanupService cleanupService,
            SseStreamTicketStore sseStreamTicketStore) {
        this.userHistoryService = userHistoryService;
        this.sseService = sseService;
        this.cleanupService = cleanupService;
        this.sseStreamTicketStore = sseStreamTicketStore;
    }

    /**
     * VULN-H17 FIX: Issues a short-lived (30s), single-use, stream-scoped opaque ticket
     * via Authorization header so EventSource never sends full-privilege JWTs in URL query strings.
     */
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @PostMapping("/stream-ticket")
    public ResponseEntity<?> issueStreamTicket(@RequestBody(required = false) Map<String, String> payload) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof UserDetailsImpl userDetails)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }
        String rawStream = payload != null ? payload.getOrDefault("stream", "AUTH") : "AUTH";
        String streamType = "ADMIN".equalsIgnoreCase(rawStream) ? "ADMIN" : "AUTH";
        if ("ADMIN".equals(streamType)) {
            boolean isAdmin = auth.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
            if (!isAdmin) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Chỉ ADMIN mới có quyền đăng ký luồng nhật ký quản trị."));
            }
        }
        String ticket = sseStreamTicketStore.issueTicket(
                userDetails.getId(),
                streamType,
                userDetails.getTokenVersion());
        return ResponseEntity.ok(Map.of(
                "ticket", ticket,
                "stream", streamType,
                "ttlSeconds", SseStreamTicketStore.TICKET_TTL_SECONDS));
    }

    private UserHistoryService.ViewerContext resolveViewer() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return new UserHistoryService.ViewerContext(null, 0);
        }
        return UserHistoryService.ViewerContext.of(auth.getName(), auth.getAuthorities());
    }

    /**
     * Phân quyền theo cấp bậc vai trò thực tế:
     * - ADMIN: toàn bộ nhật ký hoạt động (thao tác hệ thống + lịch sử đăng nhập mọi vai trò).
     * - MANAGER: lịch sử đăng nhập/đăng xuất của cá nhân, STAFF và USER (ẩn ADMIN & thao tác hệ thống).
     * - STAFF: lịch sử đăng nhập/đăng xuất của cá nhân và USER (ẩn ADMIN, MANAGER, STAFF khác & thao tác hệ thống).
     */
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @GetMapping("/get/all")
    public ResponseEntity<List<UserHistoryDTO>> findAll() {
        try {
            return ResponseEntity.ok(userHistoryService.getAllHistories(resolveViewer()));
        } catch (Exception e) {
            logger.error("Error fetching user histories: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @GetMapping("/{historyId:\\d+}")
    public ResponseEntity<?> getById(@PathVariable Long historyId) {
        try {
            Optional<UserHistoryDTO> dtoOpt = userHistoryService.getHistoryById(historyId, resolveViewer());
            return dtoOpt.<ResponseEntity<?>>map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (AccessDeniedException e) {
            // Return uniform 404 to prevent ID existence oracle for privileged logs
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            logger.error("Error fetching history {}: {}", historyId, e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    private SseEmitter completedEmptyEmitter() {
        SseEmitter completed = new SseEmitter(1_000L);
        completed.complete();
        return completed;
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @GetMapping(path = "/stream/auth-activities", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamAuthActivities(HttpServletRequest request) {
        String clientIp = request.getRemoteAddr();
        UserHistoryService.ViewerContext viewer = resolveViewer();
        logger.info("New auth activities SSE connection from: {} (user={}, level={})",
                clientIp, viewer.userId(), viewer.roleLevel());

        SseEmitter emitter = sseService.createAuthEmitter(viewer.userId(), viewer.roleLevel());
        if (emitter == null) {
            logger.debug("Failed to create auth emitter for {}, client may have disconnected", clientIp);
            return completedEmptyEmitter();
        }

        try {
            Map<String, List<?>> initialData = Map.of("content", userHistoryService.getLatestAuthActivities(viewer));
            sseService.scheduleInitialEvents(emitter, "AUTH_ACTIVITY", initialData);
        } catch (Exception e) {
            logger.debug("Failed to prepare initial auth activities for {}: {}", clientIp, e.getMessage());
            sseService.completeEmitterSafely(emitter);
        }

        logger.info("Auth emitters count: {}", sseService.getAuthEmitterCount());
        return emitter;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping(path = "/stream/admin-activities", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamAdminActivities(HttpServletRequest request) {
        String clientIp = request.getRemoteAddr();
        UserHistoryService.ViewerContext viewer = resolveViewer();
        logger.info("New admin activities SSE connection from: {} (user={})", clientIp, viewer.userId());

        SseEmitter emitter = sseService.createAdminEmitter(viewer.userId());
        if (emitter == null) {
            logger.debug("Failed to create admin emitter for {}, client may have disconnected", clientIp);
            return completedEmptyEmitter();
        }

        try {
            Map<String, List<?>> initialData = Map.of("content", userHistoryService.getLatestAdminActivities());
            sseService.scheduleInitialEvents(emitter, "ADMIN_ACTIVITY", initialData);
        } catch (Exception e) {
            logger.debug("Failed to prepare initial admin activities for {}: {}", clientIp, e.getMessage());
            sseService.completeEmitterSafely(emitter);
        }

        logger.info("Admin emitters count: {}", sseService.getAdminEmitterCount());
        return emitter;
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @GetMapping("/auth-activities")
    public ResponseEntity<?> getAuthActivities() {
        try {
            Map<String, List<?>> response = new HashMap<>();
            response.put("content", userHistoryService.getLatestAuthActivities(resolveViewer()));
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error fetching auth activities: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin-activities")
    public ResponseEntity<?> getAdminActivities() {
        try {
            Map<String, List<?>> response = new HashMap<>();
            response.put("content", userHistoryService.getLatestAdminActivities());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error fetching admin activities: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @PostMapping("/{historyId:\\d+}/mark-as-read")
    public ResponseEntity<?> markAsRead(@PathVariable Long historyId) {
        try {
            boolean success = userHistoryService.markAsRead(historyId, resolveViewer());
            return success ? ResponseEntity.ok().build() : ResponseEntity.notFound().build();
        } catch (AccessDeniedException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            logger.error("Error marking history {} as read: {}", historyId, e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @PostMapping("/mark-all-auth-as-read")
    public ResponseEntity<?> markAllAuthAsRead() {
        try {
            userHistoryService.markAllAuthAsRead(resolveViewer());
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            logger.error("Error marking all auth as read: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/mark-all-admin-as-read")
    public ResponseEntity<?> markAllAdminAsRead() {
        try {
            userHistoryService.markAllAdminAsRead();
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            logger.error("Error marking all admin as read: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @GetMapping("/unread-count")
    public ResponseEntity<?> getUnreadCount() {
        try {
            Map<String, Integer> counts = userHistoryService.getUnreadCounts(resolveViewer());
            return ResponseEntity.ok(counts);
        } catch (Exception e) {
            logger.error("Error fetching unread counts: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/status")
    public ResponseEntity<?> getSseStatus() {
        try {
            return ResponseEntity.ok(
                    Map.of(
                            "authEmitterCount", sseService.getAuthEmitterCount(),
                            "adminEmitterCount", sseService.getAdminEmitterCount()));
        } catch (Exception e) {
            logger.error("Error fetching SSE status: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/retention")
    public ResponseEntity<?> getRetentionStatus() {
        try {
            return ResponseEntity.ok(cleanupService.getStatus());
        } catch (Exception e) {
            logger.error("Error fetching retention status: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể tải cấu hình tự động dọn rác."));
        }
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/retention")
    public ResponseEntity<?> updateRetentionPolicy(
            @RequestBody UserHistoryCleanupService.RetentionPolicy policy,
            HttpServletRequest request) {
        try {
            var updated = cleanupService.updatePolicy(policy);
            UserHistoryService.ViewerContext viewer = resolveViewer();
            if (viewer.userId() != null) {
                userHistoryService.logUserActionSafely(
                        viewer.userId(),
                        UserActionType.ADMIN_ACTION,
                        "ADMIN cập nhật chính sách tự động dọn nhật ký hoạt động",
                        request.getRemoteAddr(),
                        request.getHeader("User-Agent"),
                        1);
            }
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            logger.error("Error updating retention policy: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể lưu cấu hình tự động dọn rác."));
        }
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/retention/preview")
    public ResponseEntity<?> previewRetentionPolicy(
            @RequestBody UserHistoryCleanupService.RetentionPolicy policy) {
        try {
            return ResponseEntity.ok(cleanupService.previewPolicy(policy));
        } catch (Exception e) {
            logger.error("Error previewing retention policy: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể ước tính số bản ghi cần dọn."));
        }
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/retention/cleanup-now")
    public ResponseEntity<?> cleanupNow(
            @RequestBody(required = false) UserHistoryCleanupService.RetentionPolicy policy,
            HttpServletRequest request) {
        try {
            var result = cleanupService.cleanupNow(policy);
            UserHistoryService.ViewerContext viewer = resolveViewer();
            if (viewer.userId() != null) {
                userHistoryService.logUserActionSafely(
                        viewer.userId(),
                        UserActionType.ADMIN_ACTION,
                        "ADMIN thực hiện dọn thủ công nhật ký hoạt động (retention cleanup-now)",
                        request.getRemoteAddr(),
                        request.getHeader("User-Agent"),
                        1);
            }
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error running manual activity log cleanup: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể thực hiện dọn rác nhật ký."));
        }
    }
}
