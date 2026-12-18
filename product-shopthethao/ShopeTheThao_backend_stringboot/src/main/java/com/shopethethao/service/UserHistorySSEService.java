package com.shopethethao.service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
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

    private final CopyOnWriteArrayList<AuthSubscription> authEmitters = new CopyOnWriteArrayList<>();
    private final CopyOnWriteArrayList<SseEmitter> adminEmitters = new CopyOnWriteArrayList<>();
    private final ScheduledExecutorService heartbeatExecutor = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "SSE-Heartbeat-Thread");
        t.setDaemon(true);
        return t;
    });

    private static final long TIMEOUT = 120_000L; // 2 phút
    private static final long HEARTBEAT_DELAY = 5; // 5 giây
    private static final int MAX_EMITTERS = 100;

    public UserHistorySSEService() {
        heartbeatExecutor.scheduleAtFixedRate(this::sendHeartbeat, 0, HEARTBEAT_DELAY, TimeUnit.SECONDS);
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
    }

    public SseEmitter createAuthEmitter() {
        return createAuthEmitter(null, 4);
    }

    public SseEmitter createAuthEmitter(String viewerUserId, int viewerRoleLevel) {
        cleanDeadAuthEmitters();

        if (authEmitters.size() >= MAX_EMITTERS) {
            logger.warn("Max emitters reached ({}), removing oldest emitter for auth", MAX_EMITTERS);
            AuthSubscription oldest = authEmitters.remove(0);
            if (oldest != null) {
                completeEmitter(oldest.emitter());
            }
        }

        SseEmitter emitter = new SseEmitter(TIMEOUT);
        AuthSubscription sub = new AuthSubscription(emitter, viewerUserId, viewerRoleLevel);
        authEmitters.add(sub);

        emitter.onCompletion(() -> {
            authEmitters.remove(sub);
            logger.debug("Auth emitter completed for user {}", viewerUserId);
        });
        emitter.onTimeout(() -> {
            authEmitters.remove(sub);
            logger.debug("Auth emitter timed out for user {}", viewerUserId);
        });
        emitter.onError(e -> {
            authEmitters.remove(sub);
            logger.debug("Auth emitter error for user {}: {}", viewerUserId, e.getMessage());
        });

        try {
            emitter.send(SseEmitter.event()
                    .name("INIT")
                    .data("Connection established")
                    .reconnectTime(5000));
            logger.debug("Successfully initialized auth emitter for user {} (level {})", viewerUserId, viewerRoleLevel);
        } catch (IOException e) {
            logger.debug("Failed to initialize auth emitter due to client disconnection: {}", e.getMessage());
            authEmitters.remove(sub);
            completeEmitter(emitter);
            return null;
        }
        return emitter;
    }

    public SseEmitter createAdminEmitter() {
        return createEmitter(adminEmitters, false);
    }

    private SseEmitter createEmitter(CopyOnWriteArrayList<SseEmitter> emitters, boolean isAuth) {
        cleanDeadEmitters(emitters, isAuth);

        if (emitters.size() >= MAX_EMITTERS) {
            logger.warn("Max emitters reached ({}), removing oldest emitter for {}", MAX_EMITTERS,
                    isAuth ? "auth" : "admin");
            completeEmitter(emitters.remove(0));
        }

        SseEmitter emitter = new SseEmitter(TIMEOUT);
        emitters.add(emitter);

        setupEmitterCallbacks(emitter, emitters, isAuth);

        try {
            emitter.send(SseEmitter.event()
                    .name("INIT")
                    .data("Connection established")
                    .reconnectTime(5000));
            logger.debug("Successfully initialized {} emitter", isAuth ? "auth" : "admin");
        } catch (IOException e) {
            logger.debug("Failed to initialize {} emitter due to client disconnection: {}",
                    isAuth ? "auth" : "admin", e.getMessage());
            emitters.remove(emitter);
            completeEmitter(emitter);
            return null;
        }
        return emitter;
    }

    private void setupEmitterCallbacks(SseEmitter emitter, CopyOnWriteArrayList<SseEmitter> emitters, boolean isAuth) {
        emitter.onCompletion(() -> {
            emitters.remove(emitter);
            logger.debug("Emitter completed for {}", isAuth ? "auth" : "admin");
        });
        emitter.onTimeout(() -> {
            emitters.remove(emitter);
            logger.debug("Emitter timed out for {}", isAuth ? "auth" : "admin");
        });
        emitter.onError(e -> {
            emitters.remove(emitter);
            logger.debug("Emitter error for {}: {}", isAuth ? "auth" : "admin", e.getMessage());
        });
    }

    private void sendHeartbeat() {
        try {
            sendToAuthEmitters("HEARTBEAT", sub -> "ping");
            sendToEmitters(adminEmitters, "HEARTBEAT", "ping", false);
        } catch (Exception e) {
            logger.debug("Error in heartbeat: {}", e.getMessage());
        }
    }

    private void sendToAuthEmitters(String eventName, Function<AuthSubscription, Object> payloadSupplier) {
        List<AuthSubscription> deadSubs = new ArrayList<>();

        for (AuthSubscription sub : authEmitters) {
            if (sub == null || sub.emitter() == null) {
                deadSubs.add(sub);
                continue;
            }
            try {
                Object payload = payloadSupplier.apply(sub);
                sub.emitter().send(SseEmitter.event()
                        .name(eventName)
                        .data(payload)
                        .id(String.valueOf(System.currentTimeMillis()))
                        .reconnectTime(5000));
            } catch (Exception e) {
                deadSubs.add(sub);
                completeEmitter(sub.emitter());
                log.debug("auth emitter disconnected - event: {}, reason: {}", eventName, e.getMessage());
            }
        }

        if (!deadSubs.isEmpty()) {
            authEmitters.removeAll(deadSubs);
        }
    }

    private void sendToEmitters(List<SseEmitter> emitters, String eventName, Object data, boolean isAuth) {
        List<SseEmitter> deadEmitters = new ArrayList<>();
        String emitterType = isAuth ? "auth" : "admin";

        for (SseEmitter emitter : emitters) {
            if (emitter == null) {
                deadEmitters.add(emitter);
                continue;
            }
            try {
                emitter.send(SseEmitter.event()
                        .name(eventName)
                        .data(data)
                        .id(String.valueOf(System.currentTimeMillis()))
                        .reconnectTime(5000));
            } catch (Exception e) {
                deadEmitters.add(emitter);
                completeEmitter(emitter);
                log.debug("{} emitter disconnected - event: {}, reason: {}",
                    emitterType, eventName, e.getMessage());
            }
        }

        if (!deadEmitters.isEmpty()) {
            emitters.removeAll(deadEmitters);
            log.debug("Removed {} dead {} emitters", deadEmitters.size(), emitterType);
        }
    }

    private void cleanDeadAuthEmitters() {
        List<AuthSubscription> deadSubs = new ArrayList<>();
        for (AuthSubscription sub : authEmitters) {
            if (sub == null || sub.emitter() == null || !isEmitterAlive(sub.emitter())) {
                deadSubs.add(sub);
                if (sub != null) {
                    completeEmitter(sub.emitter());
                }
            }
        }
        if (!deadSubs.isEmpty()) {
            authEmitters.removeAll(deadSubs);
        }
    }

    private void cleanDeadEmitters(List<SseEmitter> emitters, boolean isAuth) {
        List<SseEmitter> deadEmitters = new ArrayList<>();
        String emitterType = isAuth ? "auth" : "admin";
        int initialCount = emitters.size();

        for (SseEmitter emitter : emitters) {
            if (emitter == null || !isEmitterAlive(emitter)) {
                deadEmitters.add(emitter);
                completeEmitter(emitter);
            }
        }

        if (!deadEmitters.isEmpty()) {
            emitters.removeAll(deadEmitters);
            log.debug("Cleaned {} {} emitters - before: {}, after: {}",
                deadEmitters.size(), emitterType, initialCount, emitters.size());
        }
    }

    private boolean isEmitterAlive(SseEmitter emitter) {
        try {
            emitter.send(SseEmitter.event().comment("test"));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private void completeEmitter(SseEmitter emitter) {
        if (emitter != null) {
            try {
                emitter.complete();
            } catch (Exception e) {
                log.trace("Failed to complete emitter: {}", e.getMessage());
            }
        }
    }

    private void completeAllAuthEmitters() {
        authEmitters.forEach(sub -> {
            if (sub != null) {
                completeEmitter(sub.emitter());
            }
        });
        authEmitters.clear();
        logger.debug("Completed all auth emitters");
    }

    private void completeAllEmitters(List<SseEmitter> emitters, String type) {
        emitters.forEach(this::completeEmitter);
        emitters.clear();
        logger.debug("Completed all {} emitters", type);
    }

    public void notifyAuthActivity(Object data) {
        sendToAuthEmitters("AUTH_ACTIVITY", sub -> data);
    }

    public void notifyAuthActivityPerSubscriber(Function<AuthSubscription, Object> payloadSupplier) {
        sendToAuthEmitters("AUTH_ACTIVITY", payloadSupplier);
    }

    public void notifyAdminActivity(Object data) {
        sendToEmitters(adminEmitters, "ADMIN_ACTIVITY", data, false);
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
                    completeEmitter(sub.emitter());
                }
            }
            if (!userSubs.isEmpty()) {
                authEmitters.removeAll(userSubs);
            }
        }
        cleanDeadAuthEmitters();
        cleanDeadEmitters(adminEmitters, false);
        log.debug("Cleaned SSE emitters after logout for user {}", userId);
    }
}