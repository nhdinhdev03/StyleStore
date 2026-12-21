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
    private final CopyOnWriteArrayList<SseEmitter> adminEmitters = new CopyOnWriteArrayList<>();
    private final ScheduledExecutorService heartbeatExecutor = Executors.newScheduledThreadPool(2, r -> {
        Thread t = new Thread(r, "SSE-Worker-Thread");
        t.setDaemon(true);
        return t;
    });

    private static final long TIMEOUT = 120_000L; // 2 phút
    private static final long HEARTBEAT_DELAY = 15; // 15 giây
    private static final long INITIAL_SEND_DELAY_MS = 80; // Let Spring finish startAsync() first
    private static final int MAX_EMITTERS = 100;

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
        completeAllEmitters(adminEmitters, "admin");
        emitterStates.clear();
    }

    public SseEmitter createAuthEmitter() {
        return createAuthEmitter(null, 4);
    }

    public SseEmitter createAuthEmitter(String viewerUserId, int viewerRoleLevel) {
        if (authEmitters.size() >= MAX_EMITTERS) {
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
        if (adminEmitters.size() >= MAX_EMITTERS) {
            logger.warn("Max emitters reached ({}), removing oldest emitter for admin", MAX_EMITTERS);
            try {
                SseEmitter oldest = adminEmitters.remove(0);
                if (oldest != null) {
                    completeEmitterSafely(oldest);
                }
            } catch (IndexOutOfBoundsException ignored) {
                // Concurrent removal already freed capacity
            }
        }

        SseEmitter emitter = new SseEmitter(TIMEOUT);
        EmitterState state = new EmitterState();
        emitterStates.put(emitter, state);

        Runnable cleanup = () -> {
            state.closed.set(true);
            adminEmitters.remove(emitter);
            emitterStates.remove(emitter);
        };

        emitter.onCompletion(() -> {
            cleanup.run();
            logger.debug("Emitter completed for admin");
        });
        emitter.onTimeout(() -> {
            cleanup.run();
            logger.debug("Emitter timed out for admin");
        });
        emitter.onError(e -> {
            cleanup.run();
            logger.debug("Emitter error for admin: {}", e != null ? e.getMessage() : "unknown");
        });

        adminEmitters.add(emitter);
        // Do NOT call emitter.send() synchronously before controller returns —
        // let Spring finish startAsync() cleanly first to avoid Tomcat 10 RecycleRequiredException.
        logger.debug("Created admin emitter");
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
            sendToEmitters(adminEmitters, "HEARTBEAT", "ping", pingId, false);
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

    private void sendToEmitters(List<SseEmitter> emitters, String eventName, Object data, String id, boolean isAuth) {
        List<SseEmitter> deadEmitters = new ArrayList<>();
        String emitterType = isAuth ? "auth" : "admin";

        for (SseEmitter emitter : emitters) {
            if (emitter == null || !sendEventSafely(emitter, eventName, data, id)) {
                deadEmitters.add(emitter);
                if (emitter != null) {
                    emitterStates.remove(emitter);
                }
            }
        }

        if (!deadEmitters.isEmpty()) {
            emitters.removeAll(deadEmitters);
            log.debug("Removed {} dead {} emitters", deadEmitters.size(), emitterType);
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

    private void completeAllEmitters(List<SseEmitter> emitters, String type) {
        List<SseEmitter> snapshot = new ArrayList<>(emitters);
        emitters.clear();
        for (SseEmitter emitter : snapshot) {
            completeEmitterSafely(emitter);
        }
        logger.debug("Completed all {} emitters", type);
    }

    public void notifyAuthActivity(Object data) {
        sendToAuthEmitters("AUTH_ACTIVITY", sub -> data, String.valueOf(System.currentTimeMillis()));
    }

    public void notifyAuthActivityPerSubscriber(Function<AuthSubscription, Object> payloadSupplier) {
        sendToAuthEmitters("AUTH_ACTIVITY", payloadSupplier, String.valueOf(System.currentTimeMillis()));
    }

    public void notifyAdminActivity(Object data) {
        sendToEmitters(adminEmitters, "ADMIN_ACTIVITY", data, String.valueOf(System.currentTimeMillis()), false);
    }

    public int getAuthEmitterCount() {
        return authEmitters.size();
    }

    public int getAdminEmitterCount() {
        return adminEmitters.size();
    }

    public void removeEmittersForUser(String userId) {
        if (userId != null && !userId.isBlank()) {
            List<AuthSubscription> userSubs = new ArrayList<>();
            for (AuthSubscription sub : authEmitters) {
                if (sub != null && userId.equalsIgnoreCase(sub.viewerUserId())) {
                    userSubs.add(sub);
                }
            }
            if (!userSubs.isEmpty()) {
                authEmitters.removeAll(userSubs);
                for (AuthSubscription sub : userSubs) {
                    completeEmitterSafely(sub.emitter());
                }
            }
        }
        log.debug("Cleaned SSE emitters after logout for user {}", userId);
    }
}
