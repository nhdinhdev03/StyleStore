package com.shopethethao.service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.shopethethao.modules.userHistory.UserActionType;

import jakarta.annotation.PostConstruct;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;

/**
 * Configurable scheduled batched retention cleaner for UserHistory (activity logs).
 * - Persists Admin-chosen policy in ./data/activity-log-retention.json (zero DB schema change).
 * - Supports HOURS or DAYS retention, custom check interval, scope (ALL / READ_ONLY / AUTH_ONLY),
 *   and SQL Server batched DELETE TOP (?) to prevent table locks and transaction log spikes.
 */
@Slf4j
@Service
public class UserHistoryCleanupService {

    private static final Path POLICY_FILE = Path.of("data", "activity-log-retention.json");
    private static final int MAX_BATCHES_PER_RUN = 50;
    private static final List<String> AUTH_ACTION_NAMES = UserActionType.AUTH_ACTION_TYPES.stream()
            .map(Enum::name)
            .toList();

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;
    private final AtomicBoolean running = new AtomicBoolean(false);
    private final Object policyLock = new Object();

    private volatile RetentionPolicy currentPolicy = defaultPolicy();
    private volatile LocalDateTime lastCheckAt = null;
    private volatile LocalDateTime lastRunAt = null;
    private volatile long lastDeletedCount = 0L;
    private volatile long lastDurationMs = 0L;
    private volatile String lastRunTrigger = null;

    @Autowired
    public UserHistoryCleanupService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());
    }

    @PostConstruct
    public void init() {
        loadPolicyFromDisk();
        log.info("Activity log retention loaded: enabled={}, keep={} {}, interval={}m, scope={}, batchSize={}",
                currentPolicy.isEnabled(),
                currentPolicy.getRetentionValue(),
                currentPolicy.getRetentionUnit(),
                currentPolicy.getCleanupIntervalMinutes(),
                currentPolicy.getScope(),
                currentPolicy.getBatchSize());
    }

    @Data
    public static class RetentionPolicy {
        private boolean enabled = true;
        private int retentionValue = 30;
        private String retentionUnit = "DAYS"; // "HOURS" | "DAYS"
        private int cleanupIntervalMinutes = 60; // 15..1440
        private String scope = "ALL"; // "ALL" | "READ_ONLY" | "AUTH_ONLY"
        private int batchSize = 5000; // 500..20000
    }

    @Data
    public static class RetentionStatus {
        private RetentionPolicy policy;
        private long totalCount;
        private long eligibleCount;
        private LocalDateTime cutoffTime;
        private LocalDateTime lastCheckAt;
        private LocalDateTime lastRunAt;
        private long lastDeletedCount;
        private long lastDurationMs;
        private String lastRunTrigger;
        private boolean running;
    }

    @Data
    public static class CleanupResult {
        private long deletedCount;
        private long durationMs;
        private long remainingTotal;
        private long eligibleCount;
        private LocalDateTime cutoffTime;
        private LocalDateTime lastRunAt;
        private boolean skippedBecauseRunning;
    }

    private static RetentionPolicy defaultPolicy() {
        RetentionPolicy p = new RetentionPolicy();
        p.setEnabled(true);
        p.setRetentionValue(30);
        p.setRetentionUnit("DAYS");
        p.setCleanupIntervalMinutes(60);
        p.setScope("ALL");
        p.setBatchSize(5000);
        return p;
    }

    public RetentionPolicy sanitizePolicy(RetentionPolicy input) {
        RetentionPolicy clean = new RetentionPolicy();
        if (input == null) {
            return defaultPolicy();
        }
        clean.setEnabled(input.isEnabled());

        String unit = input.getRetentionUnit() == null ? "DAYS" : input.getRetentionUnit().trim().toUpperCase();
        if (!"HOURS".equals(unit) && !"DAYS".equals(unit)) {
            unit = "DAYS";
        }
        clean.setRetentionUnit(unit);

        int maxVal = "HOURS".equals(unit) ? 720 : 3650;
        int val = input.getRetentionValue();
        if (val < 1) val = "HOURS".equals(unit) ? 24 : 30;
        if (val > maxVal) val = maxVal;
        clean.setRetentionValue(val);

        int interval = input.getCleanupIntervalMinutes();
        if (interval < 15) interval = 15;
        if (interval > 1440) interval = 1440;
        clean.setCleanupIntervalMinutes(interval);

        String scope = input.getScope() == null ? "ALL" : input.getScope().trim().toUpperCase();
        if (!"ALL".equals(scope) && !"READ_ONLY".equals(scope) && !"AUTH_ONLY".equals(scope)) {
            scope = "ALL";
        }
        clean.setScope(scope);

        int batch = input.getBatchSize();
        if (batch < 500) batch = 500;
        if (batch > 20_000) batch = 20_000;
        clean.setBatchSize(batch);

        return clean;
    }

    public RetentionPolicy getPolicy() {
        return currentPolicy;
    }

    public RetentionStatus getStatus() {
        return buildStatusFor(currentPolicy);
    }

    public RetentionStatus previewPolicy(RetentionPolicy draft) {
        return buildStatusFor(sanitizePolicy(draft));
    }

    public RetentionStatus updatePolicy(RetentionPolicy incoming) {
        RetentionPolicy sanitized = sanitizePolicy(incoming);
        synchronized (policyLock) {
            this.currentPolicy = sanitized;
            savePolicyToDisk(sanitized);
        }
        log.info("Updated activity log retention policy: enabled={}, keep={} {}, interval={}m, scope={}, batchSize={}",
                sanitized.isEnabled(),
                sanitized.getRetentionValue(),
                sanitized.getRetentionUnit(),
                sanitized.getCleanupIntervalMinutes(),
                sanitized.getScope(),
                sanitized.getBatchSize());
        return buildStatusFor(sanitized);
    }

    private RetentionStatus buildStatusFor(RetentionPolicy policy) {
        RetentionStatus status = new RetentionStatus();
        status.setPolicy(policy);
        LocalDateTime cutoff = computeCutoff(policy);
        status.setCutoffTime(cutoff);
        status.setTotalCount(countTotal());
        status.setEligibleCount(countEligible(policy, cutoff));
        status.setLastCheckAt(lastCheckAt);
        status.setLastRunAt(lastRunAt);
        status.setLastDeletedCount(lastDeletedCount);
        status.setLastDurationMs(lastDurationMs);
        status.setLastRunTrigger(lastRunTrigger);
        status.setRunning(running.get());
        return status;
    }

    /**
     * Checks every 5 minutes whether the configured interval has elapsed and runs batched cleanup.
     */
    @Scheduled(fixedDelay = 300_000L, initialDelay = 60_000L)
    public void scheduledTick() {
        RetentionPolicy policy = currentPolicy;
        if (!policy.isEnabled()) {
            return;
        }
        LocalDateTime now = LocalDateTime.now();
        if (lastCheckAt != null) {
            long elapsedMinutes = Duration.between(lastCheckAt, now).toMinutes();
            if (elapsedMinutes < policy.getCleanupIntervalMinutes()) {
                return;
            }
        }
        lastCheckAt = now;
        runCleanup(policy, "SCHEDULED");
    }

    public CleanupResult cleanupNow(RetentionPolicy overridePolicy) {
        RetentionPolicy policy = overridePolicy != null ? sanitizePolicy(overridePolicy) : currentPolicy;
        return runCleanup(policy, "MANUAL");
    }

    private CleanupResult runCleanup(RetentionPolicy policy, String trigger) {
        CleanupResult result = new CleanupResult();
        LocalDateTime cutoff = computeCutoff(policy);
        result.setCutoffTime(cutoff);

        if (!running.compareAndSet(false, true)) {
            result.setSkippedBecauseRunning(true);
            result.setRemainingTotal(countTotal());
            result.setEligibleCount(countEligible(policy, cutoff));
            result.setLastRunAt(lastRunAt);
            return result;
        }

        long started = System.currentTimeMillis();
        long totalDeleted = 0L;
        try {
            int batchSize = Math.max(500, Math.min(20_000, policy.getBatchSize()));
            String sql = buildDeleteSql(policy);
            Object[] params = buildDeleteParams(policy, cutoff, batchSize);

            for (int i = 0; i < MAX_BATCHES_PER_RUN; i++) {
                int deleted = jdbcTemplate.update(sql, params);
                totalDeleted += deleted;
                if (deleted < batchSize) {
                    break;
                }
            }

            long duration = Math.max(1L, System.currentTimeMillis() - started);
            this.lastRunAt = LocalDateTime.now();
            this.lastDeletedCount = totalDeleted;
            this.lastDurationMs = duration;
            this.lastRunTrigger = trigger;

            if (totalDeleted > 0) {
                log.info("Activity log cleanup ({}) deleted {} rows older than {} in {} ms (scope={})",
                        trigger, totalDeleted, cutoff, duration, policy.getScope());
            }

            result.setDeletedCount(totalDeleted);
            result.setDurationMs(duration);
            result.setLastRunAt(this.lastRunAt);
            result.setRemainingTotal(countTotal());
            result.setEligibleCount(countEligible(policy, cutoff));
            return result;
        } finally {
            running.set(false);
        }
    }

    private LocalDateTime computeCutoff(RetentionPolicy policy) {
        LocalDateTime now = LocalDateTime.now();
        if ("HOURS".equalsIgnoreCase(policy.getRetentionUnit())) {
            return now.minusHours(policy.getRetentionValue());
        }
        return now.minusDays(policy.getRetentionValue());
    }

    private long countTotal() {
        try {
            Long cnt = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM UserHistory", Long.class);
            return cnt != null ? cnt : 0L;
        } catch (Exception e) {
            log.warn("Failed to count UserHistory rows: {}", e.getMessage());
            return 0L;
        }
    }

    private long countEligible(RetentionPolicy policy, LocalDateTime cutoff) {
        try {
            StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM UserHistory WHERE history_datetime < ?");
            List<Object> params = new ArrayList<>();
            params.add(Timestamp.valueOf(cutoff));
            appendScopeCondition(policy.getScope(), sql, params);
            Long cnt = jdbcTemplate.queryForObject(sql.toString(), Long.class, params.toArray());
            return cnt != null ? cnt : 0L;
        } catch (Exception e) {
            log.warn("Failed to count eligible UserHistory rows: {}", e.getMessage());
            return 0L;
        }
    }

    private String buildDeleteSql(RetentionPolicy policy) {
        StringBuilder sql = new StringBuilder("DELETE TOP (?) FROM UserHistory WHERE history_datetime < ?");
        List<Object> ignored = new ArrayList<>();
        appendScopeCondition(policy.getScope(), sql, ignored);
        return sql.toString();
    }

    private Object[] buildDeleteParams(RetentionPolicy policy, LocalDateTime cutoff, int batchSize) {
        List<Object> params = new ArrayList<>();
        params.add(batchSize);
        params.add(Timestamp.valueOf(cutoff));
        appendScopeCondition(policy.getScope(), new StringBuilder(), params);
        return params.toArray();
    }

    private void appendScopeCondition(String scope, StringBuilder sql, List<Object> params) {
        if ("READ_ONLY".equalsIgnoreCase(scope)) {
            sql.append(" AND read_status = 1");
        } else if ("AUTH_ONLY".equalsIgnoreCase(scope)) {
            String placeholders = String.join(",", Collections.nCopies(AUTH_ACTION_NAMES.size(), "?"));
            sql.append(" AND actionType IN (").append(placeholders).append(")");
            params.addAll(AUTH_ACTION_NAMES);
        }
    }

    private void loadPolicyFromDisk() {
        try {
            if (Files.exists(POLICY_FILE)) {
                RetentionPolicy loaded = objectMapper.readValue(POLICY_FILE.toFile(), RetentionPolicy.class);
                this.currentPolicy = sanitizePolicy(loaded);
                return;
            }
            savePolicyToDisk(this.currentPolicy);
        } catch (Exception e) {
            log.warn("Could not read retention policy file {}, using defaults: {}", POLICY_FILE, e.getMessage());
        }
    }

    private void savePolicyToDisk(RetentionPolicy policy) {
        try {
            Path parent = POLICY_FILE.getParent();
            if (parent != null && !Files.exists(parent)) {
                Files.createDirectories(parent);
            }
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(POLICY_FILE.toFile(), policy);
        } catch (Exception e) {
            log.warn("Could not persist retention policy to {}: {}", POLICY_FILE, e.getMessage());
        }
    }
}
