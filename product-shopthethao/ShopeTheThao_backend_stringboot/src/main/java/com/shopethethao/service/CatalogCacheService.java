package com.shopethethao.service;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.products.ProductsDAO;

/**
 * In-memory JSON snapshot cache for GET /api/products/get/all.
 * Hydrates active products in 5 batched JOIN FETCH queries inside one read-only
 * persistence context (avoiding Hibernate MultipleBagFetchException and N+1 loops)
 * and serializes once to UTF-8 JSON bytes. Evicted immediately on any catalog mutation.
 */
@Service
public class CatalogCacheService {

    private static final Logger logger = LoggerFactory.getLogger(CatalogCacheService.class);
    private static final long TTL_MS = 60_000L;

    private record CachedPayload(byte[] jsonBytes, long expiresAtMs) {
    }

    private final ProductsDAO productsDAO;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate readOnlyTx;
    private volatile CachedPayload cached;

    @Autowired
    public CatalogCacheService(
            ProductsDAO productsDAO,
            ObjectMapper objectMapper,
            PlatformTransactionManager transactionManager) {
        this.productsDAO = productsDAO;
        this.objectMapper = objectMapper;
        this.readOnlyTx = new TransactionTemplate(transactionManager);
        this.readOnlyTx.setReadOnly(true);
    }

    public byte[] getAllProductsJson() {
        long now = System.currentTimeMillis();
        CachedPayload snapshot = cached;
        if (snapshot != null && now < snapshot.expiresAtMs()) {
            return snapshot.jsonBytes();
        }
        synchronized (this) {
            now = System.currentTimeMillis();
            snapshot = cached;
            if (snapshot != null && now < snapshot.expiresAtMs()) {
                return snapshot.jsonBytes();
            }
            byte[] bytes = rebuildSnapshot();
            cached = new CachedPayload(bytes, System.currentTimeMillis() + TTL_MS);
            return bytes;
        }
    }

    public void evict() {
        cached = null;
    }

    private byte[] rebuildSnapshot() {
        long start = System.currentTimeMillis();
        byte[] bytes = readOnlyTx.execute(status -> {
            List<Product> base = productsDAO.findAllActiveBase();
            // Separate fetches hydrate each collection bag into the same Hibernate L1 session
            productsDAO.fetchActiveWithSizes();
            productsDAO.fetchActiveWithImages();
            productsDAO.fetchActiveWithAttributes();
            productsDAO.fetchActiveWithComments();
            try {
                return objectMapper.writeValueAsBytes(base);
            } catch (Exception e) {
                throw new IllegalStateException("Không thể serialize danh mục sản phẩm", e);
            }
        });
        logger.debug("Rebuilt catalog JSON cache ({} bytes) in {} ms",
                bytes != null ? bytes.length : 0, System.currentTimeMillis() - start);
        return bytes != null ? bytes : new byte[] { '[', ']' };
    }
}
