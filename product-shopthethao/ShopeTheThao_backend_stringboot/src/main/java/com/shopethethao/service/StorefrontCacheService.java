package com.shopethethao.service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;
import java.util.zip.GZIPOutputStream;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Shared thread-safe in-memory HTTP payload cache for public read-mostly storefront endpoints.
 * Pre-serializes JSON and pre-compresses gzip payloads so high-concurrency reads serve directly
 * from RAM with zero SQL queries, zero per-request gzip CPU work, and instant ETag 304 support.
 */
@Service
public class StorefrontCacheService {

    public static final String KEY_CATEGORIES_ALL = "categories:all";
    public static final String KEY_BRANDS_ALL = "brands:all";
    public static final String KEY_HERO_SLIDES_ACTIVE = "heroSlides:active";
    public static final String KEY_ANNOUNCEMENTS_ACTIVE = "announcements:active";
    public static final String KEY_ANNOUNCEMENTS_TOPBAR = "announcements:topBar";
    public static final String KEY_MOTION_SHOWCASE_ACTIVE = "motionShowcase:active";
    public static final String PREFIX_PRODUCT_DETAIL = "product:detail:";
    public static final String PREFIX_PRODUCT_COMMENTS = "product:comments:";

    private static final int GZIP_THRESHOLD_BYTES = 256;
    private static final int MAX_DYNAMIC_ENTRIES = 600;
    private static final CacheControl PUBLIC_REVALIDATE = CacheControl.noCache().cachePublic().mustRevalidate();

    public record CachedHttpPayload(
            int status,
            byte[] rawBytes,
            byte[] gzipBytes,
            String etag,
            MediaType contentType,
            long expiresAtMs) {
    }

    private final ObjectMapper objectMapper;
    private final TransactionTemplate readOnlyTx;
    private final ConcurrentHashMap<String, CachedHttpPayload> cache = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Object> keyLocks = new ConcurrentHashMap<>();

    @Autowired
    public StorefrontCacheService(
            ObjectMapper objectMapper,
            PlatformTransactionManager transactionManager) {
        this.objectMapper = objectMapper;
        this.readOnlyTx = new TransactionTemplate(transactionManager);
        this.readOnlyTx.setReadOnly(true);
    }

    public CachedHttpPayload getOrLoadJson(String key, long ttlMs, Supplier<Object> loader) {
        return getOrLoadInternal(key, ttlMs, loader, true);
    }

    /**
     * Loads and caches non-null results; returns null immediately without caching 404 misses
     * to prevent cache pollution from invalid or restricted entity IDs.
     */
    public CachedHttpPayload getOrLoadJsonOrNull(String key, long ttlMs, Supplier<Object> loader) {
        return getOrLoadInternal(key, ttlMs, loader, false);
    }

    private CachedHttpPayload getOrLoadInternal(
            String key,
            long ttlMs,
            Supplier<Object> loader,
            boolean cacheNullAsNoContent) {
        long now = System.currentTimeMillis();
        CachedHttpPayload existing = cache.get(key);
        if (existing != null && now < existing.expiresAtMs()) {
            return existing;
        }
        Object lock = keyLocks.computeIfAbsent(key, k -> new Object());
        synchronized (lock) {
            now = System.currentTimeMillis();
            existing = cache.get(key);
            if (existing != null && now < existing.expiresAtMs()) {
                return existing;
            }
            CachedHttpPayload built = readOnlyTx.execute(status -> {
                Object data = loader.get();
                if (data == null) {
                    if (!cacheNullAsNoContent) {
                        return null;
                    }
                    return buildPayload(HttpStatus.NO_CONTENT.value(), new byte[0], MediaType.APPLICATION_JSON,
                            System.currentTimeMillis() + ttlMs);
                }
                try {
                    byte[] raw = objectMapper.writeValueAsBytes(data);
                    return buildPayload(HttpStatus.OK.value(), raw, MediaType.APPLICATION_JSON,
                            System.currentTimeMillis() + ttlMs);
                } catch (Exception e) {
                    throw new IllegalStateException("Không thể serialize dữ liệu cache cho " + key, e);
                }
            });
            if (built != null) {
                if (cache.size() >= MAX_DYNAMIC_ENTRIES
                        && (key.startsWith(PREFIX_PRODUCT_DETAIL) || key.startsWith(PREFIX_PRODUCT_COMMENTS))) {
                    evictDynamicDetailsAndComments();
                }
                cache.put(key, built);
            }
            return built;
        }
    }

    public static CachedHttpPayload buildPayload(
            int status,
            byte[] rawBytes,
            MediaType contentType,
            long expiresAtMs) {
        byte[] safeRaw = rawBytes != null ? rawBytes : new byte[0];
        byte[] gzip = safeRaw.length >= GZIP_THRESHOLD_BYTES ? compressGzip(safeRaw) : null;
        String etag = computeEtag(safeRaw, status);
        return new CachedHttpPayload(status, safeRaw, gzip, etag, contentType, expiresAtMs);
    }

    public static ResponseEntity<byte[]> buildResponse(
            CachedHttpPayload payload,
            String acceptEncoding,
            String ifNoneMatch) {
        return buildResponse(payload, acceptEncoding, ifNoneMatch, PUBLIC_REVALIDATE);
    }

    public static ResponseEntity<byte[]> buildResponse(
            CachedHttpPayload payload,
            String acceptEncoding,
            String ifNoneMatch,
            CacheControl cacheControl) {
        if (payload == null) {
            return ResponseEntity.notFound().build();
        }
        CacheControl resolvedCacheControl = cacheControl != null ? cacheControl : PUBLIC_REVALIDATE;
        if (matchesEtag(ifNoneMatch, payload.etag())) {
            return ResponseEntity.status(HttpStatus.NOT_MODIFIED)
                    .cacheControl(resolvedCacheControl)
                    .eTag(payload.etag())
                    .header(HttpHeaders.VARY, HttpHeaders.ACCEPT_ENCODING)
                    .build();
        }
        if (payload.status() == HttpStatus.NO_CONTENT.value()) {
            return ResponseEntity.noContent()
                    .cacheControl(resolvedCacheControl)
                    .eTag(payload.etag())
                    .header(HttpHeaders.VARY, HttpHeaders.ACCEPT_ENCODING)
                    .build();
        }
        boolean acceptsGzip = acceptEncoding != null && acceptEncoding.toLowerCase().contains("gzip");
        boolean useGzip = acceptsGzip && payload.gzipBytes() != null && payload.gzipBytes().length > 0;
        byte[] body = useGzip ? payload.gzipBytes() : payload.rawBytes();

        ResponseEntity.BodyBuilder builder = ResponseEntity.status(payload.status())
                .cacheControl(resolvedCacheControl)
                .eTag(payload.etag())
                .contentType(payload.contentType() != null ? payload.contentType() : MediaType.APPLICATION_JSON)
                .contentLength(body.length)
                .header(HttpHeaders.VARY, HttpHeaders.ACCEPT_ENCODING);
        if (useGzip) {
            builder.header(HttpHeaders.CONTENT_ENCODING, "gzip");
        }
        return builder.body(body);
    }

    public static boolean matchesEtag(String ifNoneMatchHeader, String currentEtag) {
        if (ifNoneMatchHeader == null || ifNoneMatchHeader.isBlank() || currentEtag == null) {
            return false;
        }
        String normalizedCurrent = stripQuotesAndWeak(currentEtag);
        for (String candidate : ifNoneMatchHeader.split(",")) {
            String trimmed = candidate.trim();
            if ("*".equals(trimmed)) {
                return true;
            }
            if (normalizedCurrent.equals(stripQuotesAndWeak(trimmed))) {
                return true;
            }
        }
        return false;
    }

    private static String stripQuotesAndWeak(String tag) {
        String s = tag.trim();
        if (s.startsWith("W/") || s.startsWith("w/")) {
            s = s.substring(2).trim();
        }
        if (s.length() >= 2 && s.startsWith("\"") && s.endsWith("\"")) {
            s = s.substring(1, s.length() - 1);
        }
        return s;
    }

    private static byte[] compressGzip(byte[] raw) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream(Math.max(128, raw.length / 4));
             GZIPOutputStream gzipOut = new GZIPOutputStream(baos)) {
            gzipOut.write(raw);
            gzipOut.finish();
            return baos.toByteArray();
        } catch (IOException e) {
            return null;
        }
    }

    private static String computeEtag(byte[] raw, int status) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            md.update(Integer.toString(status).getBytes(StandardCharsets.US_ASCII));
            md.update(raw);
            byte[] digest = md.digest();
            return HexFormat.of().formatHex(digest, 0, 12);
        } catch (Exception e) {
            return Integer.toHexString(status) + "-" + raw.length;
        }
    }

    public void evictKey(String key) {
        cache.remove(key);
    }

    public void evictPrefix(String prefix) {
        cache.keySet().removeIf(k -> k.startsWith(prefix));
    }

    public void evictCategories() {
        cache.remove(KEY_CATEGORIES_ALL);
    }

    public void evictBrands() {
        cache.remove(KEY_BRANDS_ALL);
    }

    public void evictHeroSlides() {
        cache.remove(KEY_HERO_SLIDES_ACTIVE);
    }

    public void evictAnnouncements() {
        cache.remove(KEY_ANNOUNCEMENTS_ACTIVE);
        cache.remove(KEY_ANNOUNCEMENTS_TOPBAR);
    }

    public void evictMotionShowcase() {
        cache.remove(KEY_MOTION_SHOWCASE_ACTIVE);
    }

    public void evictProductDetail(Integer productId) {
        if (productId != null) {
            cache.remove(PREFIX_PRODUCT_DETAIL + productId);
        }
    }

    public void evictAllProductDetails() {
        evictPrefix(PREFIX_PRODUCT_DETAIL);
    }

    public void evictComments(Integer productId) {
        if (productId != null) {
            cache.remove(PREFIX_PRODUCT_COMMENTS + productId);
        }
    }

    public void evictAllComments() {
        evictPrefix(PREFIX_PRODUCT_COMMENTS);
    }

    public void evictCatalogDependents() {
        evictAllProductDetails();
        evictMotionShowcase();
    }

    private void evictDynamicDetailsAndComments() {
        evictPrefix(PREFIX_PRODUCT_DETAIL);
        evictPrefix(PREFIX_PRODUCT_COMMENTS);
    }

    public void evictAll() {
        cache.clear();
    }
}
