package com.shopethethao.service;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Function;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
public class UserHistorySSEService {
    private static final Logger logger = LoggerFactory.getLogger(UserHistorySSEService.class);

    public record AuthSubscription(SseEmitter emitter, String viewerUserId, int viewerRoleLevel) {}
    public record AdminSubscription(SseEmitter emitter, String viewerUserId) {}

    /**
     * Per-emitter synchronization guard preventing concurrent Tomcat writes/completes
     * that otherwise trigger CoyoteAdapter$RecycleRequiredException under Tomcat 10.
     */
    private static final class EmitterState {
        final Object lock = new Object();
        final AtomicBoolean closed = new AtomicBoolean(false);
    }

    private final ConcurrentHashMap<SseEmitter, EmitterState> emitterStates = new ConcurrentHashMap<>();
    private final CopyOnWriteArrayList<AuthSubscription> authEmitters = new CopyOnWriteArrayList<>();
    private final CopyOnWriteArrayList<AdminSubscription> adminEmitters = new CopyOnWriteArrayList<>();
    private final ScheduledExecutorService heartbeatExecutor = Executors.newScheduledThreadPool(2, r -> {
        Thread t = new Thread(r, "SSE-Worker-Thread");
        t.setDaemon(true);
        return t;
    });

    private static final long TIMEOUT = 120_000L; // 2 phút
    private static final long HEARTBEAT_DELAY = 15; // 15 giây
    private static final long INITIAL_SEND_DELAY_MS = 80; // Let Spring finish startAsync() first
    private static final int MAX_EMITTERS = 100;
    private static final int MAX_EMITTERS_PER_USER = 5;
    private static final int MAX_NON_ADMIN_AUTH_EMITTERS = 70;

    public UserHistorySSEService() {
        heartbeatExecutor.scheduleWithFixedDelay(
                this::sendHeartbeat, HEARTBEAT_DELAY, HEARTBEAT_DELAY, TimeUnit.SECONDS);
    }

    @PreDestroy
    public void shutdown() {
        heartbeatExecutor.shutdown();
        try {
            if (!heartbeatExecutor.awaitTermination(5, TimeUnit.SECONDS)) {
                heartbeatExecutor.shutdownNow();
            }
        } catch (InterruptedException e) {
            logger.error("Error shutting down heartbeat executor", e);
            Thread.currentThread().interrupt();
        }
        completeAllAuthEmitters();
        completeAllAdminEmitters();
        emitterStates.clear();
    }

    public SseEmitter createAuthEmitter() {
        return createAuthEmitter(null, 4);
    }

    public SseEmitter createAuthEmitter(String viewerUserId, int viewerRoleLevel) {
        // Enforce per-user connection cap so one user cannot flood or evict others
        if (viewerUserId != null && !viewerUserId.isBlank()) {
            List<AuthSubscription> sameUser = authEmitters.stream()
                    .filter(s -> s != null && viewerUserId.equalsIgnoreCase(s.viewerUserId()))
                    .toList();
            int excess = sameUser.size() - (MAX_EMITTERS_PER_USER - 1);
            for (int i = 0; i < excess; i++) {
                AuthSubscription old = sameUser.get(i);
                authEmitters.remove(old);
                completeEmitterSafely(old.emitter());
            }
        }

        // Protect ADMIN streams from eviction by lower-privilege STAFF/MANAGER pools
        if (viewerRoleLevel < 4) {
            long nonAdminCount = authEmitters.stream().filter(s -> s != null && s.viewerRoleLevel() < 4).count();
            if (nonAdminCount >= MAX_NON_ADMIN_AUTH_EMITTERS) {
                authEmitters.stream()
                        .filter(s -> s != null && s.viewerRoleLevel() < 4)
                        .findFirst()
                        .ifPresent(oldest -> {
                            authEmitters.remove(oldest);
                            completeEmitterSafely(oldest.emitter());
                        });
            }
        } else if (authEmitters.size() >= MAX_EMITTERS) {
            logger.warn("Max emitters reached ({}), removing oldest emitter for auth", MAX_EMITTERS);
            try {
                AuthSubscription oldest = authEmitters.remove(0);
                if (oldest != null) {
                    completeEmitterSafely(oldest.emitter());
                }
            } catch (IndexOutOfBoundsException ignored) {
                // Concurrent removal already freed capacity
            }
        }

        SseEmitter emitter = new SseEmitter(TIMEOUT);
        EmitterState state = new EmitterState();
        emitterStates.put(emitter, state);

        AuthSubscription sub = new AuthSubscription(emitter, viewerUserId, viewerRoleLevel);

        Runnable cleanup = () -> {
            state.closed.set(true);
            authEmitters.remove(sub);
            emitterStates.remove(emitter);
        };

        emitter.onCompletion(() -> {
            cleanup.run();
            logger.debug("Auth emitter completed for user {}", viewerUserId);
        });
        emitter.onTimeout(() -> {
            cleanup.run();
            logger.debug("Auth emitter timed out for user {}", viewerUserId);
        });
        emitter.onError(e -> {
            cleanup.run();
            logger.debug("Auth emitter error for user {}: {}", viewerUserId,
                    e != null ? e.getMessage() : "unknown");
        });

        authEmitters.add(sub);
        // Do NOT call emitter.send() synchronously before controller returns —
        // let Spring finish startAsync() cleanly first to avoid Tomcat 10 RecycleRequiredException.
        logger.debug("Created auth emitter for user {} (level {})", viewerUserId, viewerRoleLevel);
        return emitter;
    }

    public SseEmitter createAdminEmitter() {
        return createAdminEmitter(null);
    }

    public SseEmitter createAdminEmitter(String viewerUserId) {
        if (viewerUserId != null && !viewerUserId.isBlank()) {
            List<AdminSubscription> sameUser = adminEmitters.stream()
                    .filter(s -> s != null && viewerUserId.equalsIgnoreCase(s.viewerUserId()))
                    .toList();
            int excess = sameUser.size() - (MAX_EMITTERS_PER_USER - 1);
            for (int i = 0; i < excess; i++) {
                AdminSubscription old = sameUser.get(i);
                adminEmitters.remove(old);
                completeEmitterSafely(old.emitter());
            }
        }

        if (adminEmitters.size() >= MAX_EMITTERS) {
            logger.warn("Max emitters reached ({}), removing oldest emitter for admin", MAX_EMITTERS);
            try {
                AdminSubscription oldest = adminEmitters.remove(0);
                if (oldest != null) {
                    completeEmitterSafely(oldest.emitter());
                }
            } catch (IndexOutOfBoundsException ignored) {
                // Concurrent removal already freed capacity
            }
        }

        SseEmitter emitter = new SseEmitter(TIMEOUT);
        EmitterState state = new EmitterState();
        emitterStates.put(emitter, state);

        AdminSubscription sub = new AdminSubscription(emitter, viewerUserId);

        Runnable cleanup = () -> {
            state.closed.set(true);
            adminEmitters.remove(sub);
            emitterStates.remove(emitter);
        };

        emitter.onCompletion(() -> {
            cleanup.run();
            logger.debug("Emitter completed for admin user {}", viewerUserId);
        });
        emitter.onTimeout(() -> {
            cleanup.run();
            logger.debug("Emitter timed out for admin user {}", viewerUserId);
        });
        emitter.onError(e -> {
            cleanup.run();
            logger.debug("Emitter error for admin user {}: {}", viewerUserId, e != null ? e.getMessage() : "unknown");
        });

        adminEmitters.add(sub);
        logger.debug("Created admin emitter for user {}", viewerUserId);
        return emitter;
    }

    /**
     * Dispatches INIT and initial snapshot slightly after controller return so
     * ResponseBodyEmitterReturnValueHandler finishes startAsync() cleanly first.
     */
    public void scheduleInitialEvents(SseEmitter emitter, String eventName, Object data) {
        if (emitter == null) return;
        String eventId = String.valueOf(System.currentTimeMillis());
        try {
            heartbeatExecutor.schedule(() -> {
                if (!sendEventSafely(emitter, "INIT", "Connection established", null)) {
                    return;
                }
                if (data != null && eventName != null) {
                    sendEventSafely(emitter, eventName, data, eventId);
                }
            }, INITIAL_SEND_DELAY_MS, TimeUnit.MILLISECONDS);
        } catch (Exception e) {
            log.debug("Failed to schedule initial SSE events: {}", e.getMessage());
            completeEmitterSafely(emitter);
        }
    }

    /**
     * Thread-safe event write guarded by per-emitter lock and closed flag.
     * Returns false if the emitter is already closed or failed during send.
     */
    public boolean sendEventSafely(SseEmitter emitter, String eventName, Object data, String id) {
        if (emitter == null) return false;
        EmitterState state = emitterStates.get(emitter);
        if (state == null || state.closed.get()) return false;

        synchronized (state.lock) {
            if (state.closed.get()) return false;
            try {
                SseEmitter.SseEventBuilder builder = SseEmitter.event()
                        .name(eventName)
                        .data(data)
                        .reconnectTime(5000);
                if (id != null && !id.isBlank()) {
                    builder.id(id);
                }
                emitter.send(builder);
                return true;
            } catch (Exception e) {
                markClosedAndCompleteLocked(emitter, state);
                log.debug("SSE emitter disconnected during send (event={}): {}", eventName, e.getMessage());
                return false;
            }
        }
    }

    public void completeEmitterSafely(SseEmitter emitter) {
        if (emitter == null) return;
        EmitterState state = emitterStates.get(emitter);
        if (state == null) {
            try {
                emitter.complete();
            } catch (Exception e) {
                log.trace("Failed to complete untracked emitter: {}", e.getMessage());
            }
            return;
        }
        synchronized (state.lock) {
            markClosedAndCompleteLocked(emitter, state);
        }
        emitterStates.remove(emitter);
    }

    private void markClosedAndCompleteLocked(SseEmitter emitter, EmitterState state) {
        if (!state.closed.compareAndSet(false, true)) {
            return;
        }
        try {
            emitter.complete();
        } catch (Exception e) {
            log.trace("Failed to complete emitter: {}", e.getMessage());
        }
    }

    private void sendHeartbeat() {
        try {
            String pingId = String.valueOf(System.currentTimeMillis());
            sendToAuthEmitters("HEARTBEAT", sub -> "ping", pingId);
            sendToAdminEmitters("HEARTBEAT", "ping", pingId);
        } catch (Exception e) {
            logger.debug("Error in heartbeat: {}", e.getMessage());
        }
    }

    private void sendToAuthEmitters(String eventName, Function<AuthSubscription, Object> payloadSupplier, String id) {
        List<AuthSubscription> deadSubs = new ArrayList<>();

        for (AuthSubscription sub : authEmitters) {
            if (sub == null || sub.emitter() == null) {
                deadSubs.add(sub);
                continue;
            }
            Object payload;
            try {
                payload = payloadSupplier.apply(sub);
            } catch (Exception e) {
                log.debug("Error building auth SSE payload for event {}: {}", eventName, e.getMessage());
                continue;
            }
            if (!sendEventSafely(sub.emitter(), eventName, payload, id)) {
                deadSubs.add(sub);
                emitterStates.remove(sub.emitter());
            }
        }

        if (!deadSubs.isEmpty()) {
            authEmitters.removeAll(deadSubs);
        }
    }

    private void sendToAdminEmitters(String eventName, Object data, String id) {
        List<AdminSubscription> deadSubs = new ArrayList<>();

        for (AdminSubscription sub : adminEmitters) {
            if (sub == null || sub.emitter() == null || !sendEventSafely(sub.emitter(), eventName, data, id)) {
                deadSubs.add(sub);
                if (sub != null && sub.emitter() != null) {
                    emitterStates.remove(sub.emitter());
                }
            }
        }

        if (!deadSubs.isEmpty()) {
            adminEmitters.removeAll(deadSubs);
            log.debug("Removed {} dead admin emitters", deadSubs.size());
        }
    }

    private void completeAllAuthEmitters() {
        List<AuthSubscription> snapshot = new ArrayList<>(authEmitters);
        authEmitters.clear();
        for (AuthSubscription sub : snapshot) {
            if (sub != null) {
                completeEmitterSafely(sub.emitter());
            }
        }
        logger.debug("Completed all auth emitters");
    }

    private void completeAllAdminEmitters() {
        List<AdminSubscription> snapshot = new ArrayList<>(adminEmitters);
        adminEmitters.clear();
        for (AdminSubscription sub : snapshot) {
            if (sub != null) {
                completeEmitterSafely(sub.emitter());
            }
        }
        logger.debug("Completed all admin emitters");
    }

    public void notifyAuthActivity(Object data) {
        sendToAuthEmitters("AUTH_ACTIVITY", sub -> data, String.valueOf(System.currentTimeMillis()));
    }

    public void notifyAuthActivityPerSubscriber(Function<AuthSubscription, Object> payloadSupplier) {
        sendToAuthEmitters("AUTH_ACTIVITY", payloadSupplier, String.valueOf(System.currentTimeMillis()));
    }

    public void notifyAdminActivity(Object data) {
        sendToAdminEmitters("ADMIN_ACTIVITY", data, String.valueOf(System.currentTimeMillis()));
    }

    public int getAuthEmitterCount() {
        return authEmitters.size();
    }

    public int getAdminEmitterCount() {
        return adminEmitters.size();
    }

    public void removeEmittersForUser(String userId) {
        if (userId != null && !userId.isBlank()) {
            List<AuthSubscription> userAuthSubs = new ArrayList<>();
            for (AuthSubscription sub : authEmitters) {
                if (sub != null && userId.equalsIgnoreCase(sub.viewerUserId())) {
                    userAuthSubs.add(sub);
                }
            }
            if (!userAuthSubs.isEmpty()) {
                authEmitters.removeAll(userAuthSubs);
                for (AuthSubscription sub : userAuthSubs) {
                    completeEmitterSafely(sub.emitter());
                }
            }

            List<AdminSubscription> userAdminSubs = new ArrayList<>();
            for (AdminSubscription sub : adminEmitters) {
                if (sub != null && userId.equalsIgnoreCase(sub.viewerUserId())) {
                    userAdminSubs.add(sub);
                }
            }
            if (!userAdminSubs.isEmpty()) {
                adminEmitters.removeAll(userAdminSubs);
                for (AdminSubscription sub : userAdminSubs) {
                    completeEmitterSafely(sub.emitter());
                }
            }
        }
        log.debug("Cleaned auth & admin SSE emitters for user {}", userId);
    }
}
