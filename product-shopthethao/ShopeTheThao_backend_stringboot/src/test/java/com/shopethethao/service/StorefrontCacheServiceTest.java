package com.shopethethao.service;

import static org.junit.jupiter.api.Assertions.*;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.SimpleTransactionStatus;

import com.fasterxml.jackson.databind.ObjectMapper;

class StorefrontCacheServiceTest {

    private StorefrontCacheService cacheService;

    @BeforeEach
    void setUp() {
        PlatformTransactionManager txManager = Mockito.mock(PlatformTransactionManager.class);
        Mockito.when(txManager.getTransaction(Mockito.any(TransactionDefinition.class)))
                .thenReturn(new SimpleTransactionStatus());
        cacheService = new StorefrontCacheService(new ObjectMapper(), txManager);
    }

    @Test
    void concurrentRequestsShareSingleLoaderExecutionPerKey() throws Exception {
        AtomicInteger loads = new AtomicInteger(0);
        int threads = 20;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch startGate = new CountDownLatch(1);
        CountDownLatch doneGate = new CountDownLatch(threads);

        for (int i = 0; i < threads; i++) {
            pool.submit(() -> {
                try {
                    startGate.await();
                    StorefrontCacheService.CachedHttpPayload payload = cacheService.getOrLoadJson(
                            StorefrontCacheService.KEY_CATEGORIES_ALL,
                            60_000L,
                            () -> {
                                loads.incrementAndGet();
                                return List.of(Map.of("id", 1, "name", "Giày chạy bộ " + "x".repeat(300)));
                            });
                    assertNotNull(payload);
                    assertEquals(HttpStatus.OK.value(), payload.status());
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                } finally {
                    doneGate.countDown();
                }
            });
        }

        startGate.countDown();
        doneGate.await();
        pool.shutdownNow();

        assertEquals(1, loads.get(), "Concurrent callers must share a single DB rebuild on cache miss");
    }

    @Test
    void buildResponseSupportsPreGzippedPayloadsTinyPayloadsNoContentAnd304Etag() {
        String largeText = "StyleStore-VN-Catalog-Entry-".repeat(20);
        StorefrontCacheService.CachedHttpPayload largePayload = cacheService.getOrLoadJson(
                StorefrontCacheService.KEY_HERO_SLIDES_ACTIVE,
                15_000L,
                () -> Map.of("headline", largeText));

        assertNotNull(largePayload.gzipBytes());
        assertTrue(largePayload.gzipBytes().length < largePayload.rawBytes().length);

        ResponseEntity<byte[]> gzippedRes = StorefrontCacheService.buildResponse(largePayload, "gzip, br", null);
        assertEquals(HttpStatus.OK, gzippedRes.getStatusCode());
        assertEquals("gzip", gzippedRes.getHeaders().getFirst(HttpHeaders.CONTENT_ENCODING));
        assertNotNull(gzippedRes.getHeaders().getETag());
        assertEquals(largePayload.gzipBytes().length, gzippedRes.getBody().length);

        // Conditional request matching ETag returns 304 Not Modified without body
        ResponseEntity<byte[]> notModified = StorefrontCacheService.buildResponse(
                largePayload, "gzip", gzippedRes.getHeaders().getETag());
        assertEquals(HttpStatus.NOT_MODIFIED, notModified.getStatusCode());
        assertNull(notModified.getBody());

        // Weak ETag format also matches
        ResponseEntity<byte[]> weakNotModified = StorefrontCacheService.buildResponse(
                largePayload, "gzip", "W/\"" + largePayload.etag() + "\"");
        assertEquals(HttpStatus.NOT_MODIFIED, weakNotModified.getStatusCode());

        // Tiny payloads (<256 bytes) omit redundant gzip wrapper
        StorefrontCacheService.CachedHttpPayload tinyPayload = cacheService.getOrLoadJson(
                StorefrontCacheService.PREFIX_PRODUCT_COMMENTS + 99,
                30_000L,
                List::of);
        assertNull(tinyPayload.gzipBytes());
        ResponseEntity<byte[]> tinyRes = StorefrontCacheService.buildResponse(tinyPayload, "gzip", null);
        assertNull(tinyRes.getHeaders().getFirst(HttpHeaders.CONTENT_ENCODING));
        assertEquals("[]", new String(tinyRes.getBody(), StandardCharsets.UTF_8));

        // Null loader caches 204 No Content cleanly for empty announcements
        StorefrontCacheService.CachedHttpPayload emptyAnnouncement = cacheService.getOrLoadJson(
                StorefrontCacheService.KEY_ANNOUNCEMENTS_ACTIVE,
                15_000L,
                () -> null);
        ResponseEntity<byte[]> noContentRes = StorefrontCacheService.buildResponse(emptyAnnouncement, "gzip", null);
        assertEquals(HttpStatus.NO_CONTENT, noContentRes.getStatusCode());
    }

    @Test
    void getOrLoadJsonOrNullNeverCaches404MissesAndEvictionWorks() {
        AtomicInteger missLoads = new AtomicInteger(0);
        assertNull(cacheService.getOrLoadJsonOrNull("product:detail:99999", 30_000L, () -> {
            missLoads.incrementAndGet();
            return null;
        }));
        assertNull(cacheService.getOrLoadJsonOrNull("product:detail:99999", 30_000L, () -> {
            missLoads.incrementAndGet();
            return null;
        }));
        assertEquals(2, missLoads.get(), "404 misses must never be cached");

        AtomicInteger hitLoads = new AtomicInteger(0);
        cacheService.getOrLoadJsonOrNull(StorefrontCacheService.PREFIX_PRODUCT_DETAIL + 10, 30_000L, () -> {
            hitLoads.incrementAndGet();
            return Map.of("id", 10);
        });
        cacheService.getOrLoadJsonOrNull(StorefrontCacheService.PREFIX_PRODUCT_DETAIL + 10, 30_000L, () -> {
            hitLoads.incrementAndGet();
            return Map.of("id", 10);
        });
        assertEquals(1, hitLoads.get());

        cacheService.evictCatalogDependents();
        cacheService.getOrLoadJsonOrNull(StorefrontCacheService.PREFIX_PRODUCT_DETAIL + 10, 30_000L, () -> {
            hitLoads.incrementAndGet();
            return Map.of("id", 10);
        });
        assertEquals(2, hitLoads.get());
    }
}
