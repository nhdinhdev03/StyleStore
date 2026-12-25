package com.shopethethao.auth.security.token;

import java.time.Instant;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

import com.shopethethao.utils.TokenHashUtil;

/**
 * Short-lived, single-use, stream-scoped opaque tickets for SSE (EventSource) connections.
 * Replaces passing full-privilege session JWTs in URL query strings (?token=).
 */
@Component
public class SseStreamTicketStore {

    public static final long TICKET_TTL_SECONDS = 30L;
    private static final int MAX_PENDING_TICKETS = 2000;

    public record TicketPayload(String userId, String streamType, int tokenVersion, Instant expiresAt) {}

    private final ConcurrentHashMap<String, TicketPayload> tickets = new ConcurrentHashMap<>();

    public String issueTicket(String userId, String streamType, int tokenVersion) {
        if (userId == null || userId.isBlank() || streamType == null || streamType.isBlank()) {
            throw new IllegalArgumentException("Invalid SSE ticket parameters");
        }
        pruneExpired();
        if (tickets.size() >= MAX_PENDING_TICKETS) {
            evictOldest(Math.max(1, MAX_PENDING_TICKETS / 10));
        }
        String rawTicket = TokenHashUtil.generateOpaqueToken(32);
        tickets.put(rawTicket, new TicketPayload(
                userId,
                streamType,
                tokenVersion,
                Instant.now().plusSeconds(TICKET_TTL_SECONDS)));
        return rawTicket;
    }

    /**
     * Atomically consumes a single-use ticket matching the expected stream type.
     */
    public TicketPayload consumeTicket(String rawTicket, String expectedStreamType) {
        if (rawTicket == null || rawTicket.isBlank()) {
            return null;
        }
        TicketPayload payload = tickets.remove(rawTicket.trim());
        if (payload == null) {
            return null;
        }
        if (payload.expiresAt().isBefore(Instant.now())) {
            return null;
        }
        if (expectedStreamType != null && !expectedStreamType.equalsIgnoreCase(payload.streamType())) {
            return null;
        }
        return payload;
    }

    public void revokeTicketsForUser(String userId) {
        if (userId == null || userId.isBlank()) {
            return;
        }
        tickets.entrySet().removeIf(e -> userId.equals(e.getValue().userId()));
    }

    private void pruneExpired() {
        Instant now = Instant.now();
        tickets.entrySet().removeIf(e -> e.getValue().expiresAt().isBefore(now));
    }

    private void evictOldest(int count) {
        Iterator<Map.Entry<String, TicketPayload>> it = tickets.entrySet().iterator();
        int removed = 0;
        while (it.hasNext() && removed < count) {
            it.next();
            it.remove();
            removed++;
        }
    }
}
