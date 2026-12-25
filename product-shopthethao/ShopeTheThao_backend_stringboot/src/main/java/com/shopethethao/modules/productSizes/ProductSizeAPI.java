package com.shopethethao.modules.productSizes;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.CatalogCacheService;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;
import com.shopethethao.utils.SlugUtil;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping({"/api/productsizes", "/api/product-variants"})
public class ProductSizeAPI {

    @Autowired
    private ProductSizeDAO productSizeDao;

    @Autowired
    private CatalogCacheService catalogCacheService;

    @Autowired(required = false)
    private UserHistoryService userHistoryService;

    @Autowired(required = false)
    private HttpServletRequest httpRequest;

    private static final String AUDIT_PAGE = "Biến thể & Tồn kho";

    @GetMapping("/get/all")
    public ResponseEntity<List<ProductSize>> findAll() {
        List<ProductSize> productSize = productSizeDao.findByDeletedAtIsNull();
        return ResponseEntity.ok(productSize);
    }

    @GetMapping
    public ResponseEntity<?> findAll(@RequestParam("page") Optional<Integer> pageNo,
                                     @RequestParam("limit") Optional<Integer> limit) {
        try {
            int pageNum = pageNo.orElse(1);
            if (pageNum < 1) {
                return new ResponseEntity<>("Trang không tồn tại", HttpStatus.BAD_REQUEST);
            }
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);

            Sort sort = Sort.by(Sort.Order.desc("id"));
            Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);
            Page<ProductSize> page = productSizeDao.findByDeletedAtIsNull(pageable);

            ResponseDTO<ProductSize> responseDTO = new ResponseDTO<>();
            responseDTO.setData(page.getContent());
            responseDTO.setTotalItems(page.getTotalElements());
            responseDTO.setTotalPages(page.getTotalPages());

            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            return new ResponseEntity<>("Server error, vui lòng thử lại sau!", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @Transactional
    @PostMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<ProductSize> addProductSize(@RequestBody ProductSize productSize) {
        try {
            // VULN-H11 FIX: Reset id & soft-delete audit fields and enforce price/quantity bounds
            productSize.setId(null);
            productSize.setDeletedAt(null);
            productSize.setDeletedBy(null);
            productSize.setPreviousStatus(null);
            if (productSize.getPrice() == null || productSize.getPrice().compareTo(java.math.BigDecimal.ZERO) <= 0
                    || productSize.getQuantity() < 0) {
                return ResponseEntity.badRequest().build();
            }
            if (productSize.getSku() == null || productSize.getSku().trim().isEmpty()) {
                Integer prodId = productSize.getProduct() != null ? productSize.getProduct().getId() : null;
                String sizeName = productSize.getSize() != null ? productSize.getSize().getName() : "STD";
                String colorName = productSize.getColor() != null ? productSize.getColor().getName() : null;
                String baseSku = SlugUtil.buildVariantSku(prodId, "VAR", sizeName, colorName);
                String uniqueSku = baseSku;
                int suffix = 2;
                while (productSizeDao.existsBySku(uniqueSku)) {
                    uniqueSku = baseSku + "-" + suffix++;
                }
                productSize.setSku(uniqueSku);
            }
            if (productSize.getIsActive() == null) {
                productSize.setIsActive(true);
            }
            ProductSize savedSize = productSizeDao.save(productSize);
            catalogCacheService.evict();
            AuditLogBuilder.logSafely(
                    userHistoryService,
                    httpRequest,
                    UserActionType.CREATE_PRODUCTSIZE,
                    "Thêm biến thể SKU " + savedSize.getSku(),
                    AUDIT_PAGE,
                    "Thêm mới",
                    "SKU " + savedSize.getSku() + (savedSize.getProduct() != null ? " (SP #" + savedSize.getProduct().getId() + ")" : ""),
                    List.of(
                            AuditLogBuilder.kv("Size", savedSize.getSize() != null ? savedSize.getSize().getName() : "N/A"),
                            AuditLogBuilder.kv("Màu", savedSize.getColor() != null ? savedSize.getColor().getName() : "Không"),
                            AuditLogBuilder.kv("Giá bán", AuditLogBuilder.formatMoney(savedSize.getPrice())),
                            AuditLogBuilder.kv("Tồn kho", savedSize.getQuantity())),
                    null);
            return ResponseEntity.status(HttpStatus.CREATED).body(savedSize);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @Transactional
    @DeleteMapping("/{id}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Void> deleteProductSize(@PathVariable Integer id) {
        Optional<ProductSize> existing = productSizeDao.findById(id);
        if (existing.isPresent()) {
            ProductSize variant = existing.get();
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String actor = auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())
                    ? auth.getName()
                    : null;
            variant.setPreviousStatus(String.valueOf(Boolean.TRUE.equals(variant.getIsActive())));
            variant.setIsActive(false);
            variant.setDeletedAt(LocalDateTime.now());
            variant.setDeletedBy(actor);
            productSizeDao.save(variant);
            catalogCacheService.evict();
            AuditLogBuilder.logSafely(
                    userHistoryService,
                    httpRequest,
                    UserActionType.DELETE_PRODUCTSIZE,
                    "Xóa biến thể #" + id + " (" + variant.getSku() + ")",
                    AUDIT_PAGE,
                    "Xóa vào Thùng rác",
                    "SKU " + variant.getSku(),
                    List.of(AuditLogBuilder.kv("Tồn kho cuối", variant.getQuantity())),
                    null);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
