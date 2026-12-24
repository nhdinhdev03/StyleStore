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
import com.shopethethao.service.CatalogCacheService;
import com.shopethethao.utils.SlugUtil;

@RestController
@RequestMapping({"/api/productsizes", "/api/product-variants"})
public class ProductSizeAPI {

    @Autowired
    private ProductSizeDAO productSizeDao;

    @Autowired
    private CatalogCacheService catalogCacheService;

    @GetMapping("/get/all")
    public ResponseEntity<List<ProductSize>> findAll() {
        List<ProductSize> productSize = productSizeDao.findByDeletedAtIsNull();
        return ResponseEntity.ok(productSize);
    }

    @GetMapping
    public ResponseEntity<?> findAll(@RequestParam("page") Optional<Integer> pageNo,
                                     @RequestParam("limit") Optional<Integer> limit) {
        try {
            if (pageNo.isPresent() && pageNo.get() == 0) {
                return new ResponseEntity<>("Trang không tồn tại", HttpStatus.NOT_FOUND);
            }

            Sort sort = Sort.by(Sort.Order.desc("id"));
            Pageable pageable = PageRequest.of(pageNo.orElse(1) - 1, limit.orElse(10), sort);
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
    public ResponseEntity<ProductSize> addProductSize(@RequestBody ProductSize productSize) {
        try {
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
            return ResponseEntity.status(HttpStatus.CREATED).body(savedSize);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @Transactional
    @DeleteMapping("/{id}")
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
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
