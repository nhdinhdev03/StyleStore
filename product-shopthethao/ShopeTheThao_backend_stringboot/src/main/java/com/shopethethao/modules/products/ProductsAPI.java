package com.shopethethao.modules.products;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.dto.ProductDetailDTO;
import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.utils.VietnameseSearchUtil;
import com.shopethethao.modules.brands.Brand;
import com.shopethethao.modules.brands.BrandDAO;
import com.shopethethao.modules.categories.Categorie;
import com.shopethethao.modules.categories.CategorieDAO;
import com.shopethethao.modules.colors.Color;
import com.shopethethao.modules.colors.ColorDAO;
import com.shopethethao.modules.inventory.InventoryTransaction;
import com.shopethethao.modules.inventory.InventoryTransactionDAO;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.productSizes.ProductSizeDAO;
import com.shopethethao.modules.product_Images.ProductImages;
import com.shopethethao.modules.products.services.ProductEmailService;
import com.shopethethao.modules.size.Size;
import com.shopethethao.modules.size.SizeDAO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.ProductService;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.SlugUtil;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/products")
public class ProductsAPI {
    private static final Logger logger = LoggerFactory.getLogger(ProductsAPI.class);

    @Autowired
    private UserHistoryService userHistoryService;

    @Autowired
    private ProductsDAO productsDAO;

    @Autowired
    private ProductSizeDAO productSizeDAO;

    @Autowired
    private CategorieDAO categorieDAO;

    @Autowired
    private BrandDAO brandDAO;

    @Autowired
    private SizeDAO sizeDAO;

    @Autowired
    private ColorDAO colorDAO;

    @Autowired
    private InventoryTransactionDAO inventoryTransactionDAO;

    @Autowired
    private ProductService productService;

    @Autowired
    private HttpServletRequest request;

    @Autowired
    private ProductEmailService productEmailService;

    @GetMapping("/get/all")
    public ResponseEntity<List<Product>> findAll() {
        List<Product> products = productsDAO.findAll(Sort.by(Sort.Order.desc("id")));
        return ResponseEntity.ok(products);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Integer id) {
        Optional<Product> product = productsDAO.findByIdWithSizes(id);
        return product.map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping
    public ResponseEntity<?> findAll(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "sortBy", defaultValue = "id") String sortBy,
            @RequestParam(value = "sortDir", defaultValue = "desc") String sortDir) {
        try {
            int pageNum = pageNo.orElse(1);
            if (pageNum < 1) {
                return new ResponseEntity<>("Trang không tồn tại", HttpStatus.NOT_FOUND);
            }
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);

            String safeSortField = switch (sortBy) {
                case "name", "createdAt", "updatedAt", "id" -> sortBy;
                default -> "id";
            };
            Sort sort = sortDir.equalsIgnoreCase("asc")
                    ? Sort.by(safeSortField).ascending()
                    : Sort.by(safeSortField).descending();

            Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);
            Page<Product> page;
            if (search != null && !search.trim().isEmpty()) {
                String kw = search.trim();
                List<Product> filtered = productsDAO.findAll(sort).stream()
                        .filter(p -> matchesProduct(p, kw))
                        .toList();
                page = VietnameseSearchUtil.toPage(filtered, pageable);
            } else {
                page = productsDAO.findAll(pageable);
            }

            ResponseDTO<Product> responseDTO = new ResponseDTO<>();
            responseDTO.setData(page.getContent());
            responseDTO.setTotalItems(page.getTotalElements());
            responseDTO.setTotalPages(page.getTotalPages());

            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            logger.error("Error fetching paginated products", e);
            return new ResponseEntity<>("Server error, vui lòng thử lại sau!", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private boolean matchesProduct(Product p, String kw) {
        if (VietnameseSearchUtil.matchesAny(
                kw,
                p.getId() != null ? String.valueOf(p.getId()) : null,
                p.getName(),
                p.getSlug(),
                p.getDescription(),
                p.getCategorie() != null ? p.getCategorie().getName() : null,
                p.getBrand() != null ? p.getBrand().getName() : null)) {
            return true;
        }
        if (p.getSizes() != null) {
            for (ProductSize ps : p.getSizes()) {
                if (VietnameseSearchUtil.matchesAny(
                        kw,
                        ps.getSku(),
                        ps.getSize() != null ? ps.getSize().getName() : null,
                        ps.getColor() != null ? ps.getColor().getName() : null)) {
                    return true;
                }
            }
        }
        return false;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> createProductWithSizes(@RequestBody Product product) {
        try {
            String userId = getCurrentUserId();
            if (product.getName() == null || product.getName().trim().isEmpty()) {
                return new ResponseEntity<>("Tên sản phẩm không được để trống!", HttpStatus.BAD_REQUEST);
            }
            if (product.getCategorie() == null || product.getCategorie().getId() == null) {
                return new ResponseEntity<>("Vui lòng chọn danh mục sản phẩm!", HttpStatus.BAD_REQUEST);
            }
            if (product.getSizes() == null || product.getSizes().isEmpty()) {
                return new ResponseEntity<>("Phải có ít nhất một biến thể kích cỡ cho sản phẩm!", HttpStatus.BAD_REQUEST);
            }
            if (product.getImages() != null && product.getImages().size() > 12) {
                return new ResponseEntity<>("Số lượng hình ảnh không được vượt quá 12!", HttpStatus.BAD_REQUEST);
            }

            Categorie managedCat = categorieDAO.findById(product.getCategorie().getId())
                    .orElse(null);
            if (managedCat == null) {
                return new ResponseEntity<>("Danh mục không tồn tại!", HttpStatus.BAD_REQUEST);
            }
            product.setCategorie(managedCat);

            if (product.getBrand() != null && product.getBrand().getId() != null) {
                brandDAO.findById(product.getBrand().getId()).ifPresent(product::setBrand);
            } else {
                product.setBrand(null);
            }

            product.setName(product.getName().trim());
            product.setSlug(generateUniqueSlug(product.getSlug(), product.getName(), null));
            if (product.getProductStatus() == null || product.getProductStatus().trim().isEmpty()) {
                product.setProductStatus("ACTIVE");
            }

            // Validate variant combinations (size + color)
            Set<String> variantComboKeys = new HashSet<>();
            Set<String> reservedSkus = new HashSet<>();
            BigDecimal fallbackPrice = product.getTransientFallbackPrice() != null
                    ? product.getTransientFallbackPrice()
                    : BigDecimal.ZERO;

            for (ProductSize variant : product.getSizes()) {
                if (variant.getSize() == null || variant.getSize().getId() == null) {
                    return new ResponseEntity<>("Thông tin kích cỡ không hợp lệ!", HttpStatus.BAD_REQUEST);
                }
                Size existingSize = sizeDAO.findById(variant.getSize().getId()).orElse(null);
                if (existingSize == null) {
                    return new ResponseEntity<>("Kích cỡ không tồn tại trong hệ thống!", HttpStatus.BAD_REQUEST);
                }
                Color existingColor = null;
                if (variant.getColor() != null && variant.getColor().getId() != null) {
                    existingColor = colorDAO.findById(variant.getColor().getId()).orElse(null);
                }

                String comboKey = existingSize.getId() + "::" + (existingColor != null ? existingColor.getId() : "NULL");
                if (!variantComboKeys.add(comboKey)) {
                    return new ResponseEntity<>("Biến thể kích cỡ/màu sắc bị trùng lặp!", HttpStatus.BAD_REQUEST);
                }

                BigDecimal resolvedPrice = (variant.getPrice() != null && variant.getPrice().compareTo(BigDecimal.ZERO) > 0)
                        ? variant.getPrice()
                        : fallbackPrice;
                if (resolvedPrice.compareTo(BigDecimal.ZERO) <= 0) {
                    return new ResponseEntity<>("Giá bán theo kích cỡ phải lớn hơn 0!", HttpStatus.BAD_REQUEST);
                }

                variant.setSize(existingSize);
                variant.setColor(existingColor);
                variant.setPrice(resolvedPrice);
                if (variant.getCompareAtPrice() != null && variant.getCompareAtPrice().compareTo(resolvedPrice) <= 0) {
                    variant.setCompareAtPrice(null);
                }
                variant.setQuantity(Math.max(0, variant.getQuantity()));
                variant.setIsActive(true);
                variant.setSku(generateUniqueSku(variant.getSku(), null, product.getSlug(),
                        existingSize.getName(), existingColor != null ? existingColor.getName() : null, null, reservedSkus));
                variant.setProduct(product);
            }

            // Wire images cleanly with single primary image (UX_ProductImages_Primary) and optional color mapping
            if (product.getImages() != null && !product.getImages().isEmpty()) {
                int idx = 0;
                for (ProductImages img : product.getImages()) {
                    if (img.getImageUrl() == null || img.getImageUrl().trim().isEmpty()) {
                        return new ResponseEntity<>("URL hình ảnh không hợp lệ!", HttpStatus.BAD_REQUEST);
                    }
                    img.setImageUrl(img.getImageUrl().trim());
                    img.setSortOrder(idx);
                    img.setIsPrimary(idx == 0);
                    if (img.getColor() != null && img.getColor().getId() != null) {
                        img.setColor(colorDAO.findById(img.getColor().getId()).orElse(null));
                    } else {
                        img.setColor(null);
                    }
                    img.setProduct(product);
                    idx++;
                }
            }

            Product savedProduct = productsDAO.save(product);

            // Log initial stock in Inventory_Transactions if stock > 0
            for (ProductSize savedVar : savedProduct.getSizes()) {
                if (savedVar.getQuantity() > 0) {
                    InventoryTransaction tx = new InventoryTransaction();
                    tx.setVariant(savedVar);
                    tx.setChangeQty(savedVar.getQuantity());
                    tx.setReason("ADJUST");
                    tx.setCreatedAt(LocalDateTime.now());
                    inventoryTransactionDAO.save(tx);
                }
            }

            productEmailService.notifyUsersAboutNewProduct(savedProduct);

            safeLogUserAction(userId, UserActionType.CREATE_PRODUCT,
                    String.format("ADMIN đã tạo sản phẩm mới #%d: %s (Giá từ %,.0f đ, Tổng tồn: %d)",
                            savedProduct.getId(), savedProduct.getName(),
                            savedProduct.getPrice().doubleValue(), savedProduct.getQuantity()));

            return ResponseEntity.ok(savedProduct);
        } catch (Exception e) {
            logger.error("Error creating product: {}", e.getMessage(), e);
            return new ResponseEntity<>("Lỗi khi thêm sản phẩm: " + e.getMessage(), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> updateProduct(@PathVariable("id") Integer id, @RequestBody Product product) {
        try {
            String userId = getCurrentUserId();
            if (product == null || product.getName() == null || product.getName().trim().isEmpty()) {
                return new ResponseEntity<>("Tên sản phẩm không được để trống!", HttpStatus.BAD_REQUEST);
            }
            if (product.getSizes() == null || product.getSizes().isEmpty()) {
                return new ResponseEntity<>("Phải có ít nhất một biến thể kích cỡ cho sản phẩm!", HttpStatus.BAD_REQUEST);
            }
            if (product.getImages() != null && product.getImages().size() > 12) {
                return new ResponseEntity<>("Số lượng hình ảnh không được vượt quá 12!", HttpStatus.BAD_REQUEST);
            }

            Optional<Product> existingProductOpt = productsDAO.findByIdWithSizes(id);
            if (existingProductOpt.isEmpty()) {
                return new ResponseEntity<>("Sản phẩm không tồn tại!", HttpStatus.NOT_FOUND);
            }
            Product oldProduct = existingProductOpt.get();

            String nextName = product.getName().trim();
            boolean nameChanged = !Objects.equals(oldProduct.getName(), nextName);
            oldProduct.setName(nextName);
            oldProduct.setDescription(product.getDescription());

            if (nameChanged || (product.getSlug() != null && !product.getSlug().trim().isEmpty())) {
                oldProduct.setSlug(generateUniqueSlug(product.getSlug(), nextName, id));
            }
            if (product.getProductStatus() != null && !product.getProductStatus().trim().isEmpty()) {
                oldProduct.setProductStatus(product.getProductStatus());
            }

            if (product.getCategorie() != null && product.getCategorie().getId() != null) {
                categorieDAO.findById(product.getCategorie().getId()).ifPresent(oldProduct::setCategorie);
            }
            if (product.getBrand() != null && product.getBrand().getId() != null) {
                brandDAO.findById(product.getBrand().getId()).ifPresent(oldProduct::setBrand);
            } else if (product.getBrand() == null) {
                // Keep existing brand unless explicitly cleared with id = 0
            }

            // Update images safely respecting UX_ProductImages_Primary (only 1 primary image per product)
            if (product.getImages() != null) {
                for (ProductImages img : product.getImages()) {
                    if (img == null || img.getImageUrl() == null || img.getImageUrl().trim().isEmpty()) {
                        return new ResponseEntity<>("URL hình ảnh không hợp lệ!", HttpStatus.BAD_REQUEST);
                    }
                }
                oldProduct.getImages().clear();
                productsDAO.flush();

                int idx = 0;
                for (ProductImages img : product.getImages()) {
                    ProductImages newImage = new ProductImages();
                    newImage.setImageUrl(img.getImageUrl().trim());
                    newImage.setSortOrder(idx);
                    newImage.setIsPrimary(idx == 0);
                    if (img.getColor() != null && img.getColor().getId() != null) {
                        newImage.setColor(colorDAO.findById(img.getColor().getId()).orElse(null));
                    } else {
                        newImage.setColor(null);
                    }
                    newImage.setProduct(oldProduct);
                    oldProduct.getImages().add(newImage);
                    idx++;
                }
            }

            // Update Product_Variants IN-PLACE so FK references in Detailed_Invoices / Receipt_Products remain intact!
            BigDecimal fallbackBasePrice = product.getTransientFallbackPrice() != null
                    && product.getTransientFallbackPrice().compareTo(BigDecimal.ZERO) > 0
                    ? product.getTransientFallbackPrice()
                    : oldProduct.getPrice();

            Map<String, ProductSize> existingByCombo = new HashMap<>();
            Map<Integer, ProductSize> existingById = new HashMap<>();
            for (ProductSize existingVar : oldProduct.getSizes()) {
                String key = existingVar.getSize().getId() + "::"
                        + (existingVar.getColor() != null ? existingVar.getColor().getId() : "NULL");
                existingByCombo.put(key, existingVar);
                if (existingVar.getId() != null) {
                    existingById.put(existingVar.getId(), existingVar);
                }
            }

            Set<String> incomingCombos = new HashSet<>();
            Set<Integer> matchedExistingIds = new HashSet<>();
            Set<String> reservedSkus = new HashSet<>();
            List<ProductSize> toAdd = new ArrayList<>();

            for (ProductSize incoming : product.getSizes()) {
                if (incoming.getSize() == null || incoming.getSize().getId() == null) {
                    return new ResponseEntity<>("Thông tin kích cỡ không hợp lệ!", HttpStatus.BAD_REQUEST);
                }
                Size sizeEntity = sizeDAO.findById(incoming.getSize().getId()).orElse(null);
                if (sizeEntity == null) {
                    return new ResponseEntity<>("Kích cỡ không tồn tại!", HttpStatus.BAD_REQUEST);
                }
                Color colorEntity = null;
                if (incoming.getColor() != null && incoming.getColor().getId() != null) {
                    colorEntity = colorDAO.findById(incoming.getColor().getId()).orElse(null);
                }

                String comboKey = sizeEntity.getId() + "::" + (colorEntity != null ? colorEntity.getId() : "NULL");
                if (!incomingCombos.add(comboKey)) {
                    return new ResponseEntity<>("Kích cỡ / màu sắc bị trùng lặp!", HttpStatus.BAD_REQUEST);
                }

                BigDecimal resolvedPrice = (incoming.getPrice() != null && incoming.getPrice().compareTo(BigDecimal.ZERO) > 0)
                        ? incoming.getPrice()
                        : fallbackBasePrice;
                if (resolvedPrice == null || resolvedPrice.compareTo(BigDecimal.ZERO) <= 0) {
                    return new ResponseEntity<>("Giá bán theo kích cỡ phải lớn hơn 0!", HttpStatus.BAD_REQUEST);
                }
                int safeQty = Math.max(0, incoming.getQuantity());

                ProductSize matched = (incoming.getId() != null && existingById.containsKey(incoming.getId()))
                        ? existingById.get(incoming.getId())
                        : existingByCombo.get(comboKey);

                if (matched != null) {
                    matchedExistingIds.add(matched.getId());
                    int qtyDiff = safeQty - matched.getQuantity();
                    matched.setSize(sizeEntity);
                    matched.setColor(colorEntity);
                    matched.setPrice(resolvedPrice);
                    matched.setCompareAtPrice(incoming.getCompareAtPrice() != null
                            && incoming.getCompareAtPrice().compareTo(resolvedPrice) > 0
                            ? incoming.getCompareAtPrice()
                            : null);
                    matched.setQuantity(safeQty);
                    matched.setIsActive(true);
                    if (incoming.getSku() != null && !incoming.getSku().trim().isEmpty()) {
                        matched.setSku(generateUniqueSku(incoming.getSku(), id, oldProduct.getSlug(),
                                sizeEntity.getName(), colorEntity != null ? colorEntity.getName() : null,
                                matched.getId(), reservedSkus));
                    } else {
                        reservedSkus.add(matched.getSku());
                    }

                    if (qtyDiff != 0) {
                        InventoryTransaction tx = new InventoryTransaction();
                        tx.setVariant(matched);
                        tx.setChangeQty(qtyDiff);
                        tx.setReason("ADJUST");
                        tx.setCreatedAt(LocalDateTime.now());
                        inventoryTransactionDAO.save(tx);
                    }
                } else {
                    ProductSize created = new ProductSize();
                    created.setSize(sizeEntity);
                    created.setColor(colorEntity);
                    created.setPrice(resolvedPrice);
                    created.setCompareAtPrice(incoming.getCompareAtPrice() != null
                            && incoming.getCompareAtPrice().compareTo(resolvedPrice) > 0
                            ? incoming.getCompareAtPrice()
                            : null);
                    created.setQuantity(safeQty);
                    created.setIsActive(true);
                    created.setSku(generateUniqueSku(incoming.getSku(), id, oldProduct.getSlug(),
                            sizeEntity.getName(), colorEntity != null ? colorEntity.getName() : null,
                            null, reservedSkus));
                    toAdd.add(created);
                }
            }

            // Deactivate (or remove if unreferenced) variants omitted from incoming list
            for (ProductSize oldVar : new ArrayList<>(oldProduct.getSizes())) {
                if (oldVar.getId() != null && !matchedExistingIds.contains(oldVar.getId())) {
                    if (inventoryTransactionDAO.existsByVariant_Id(oldVar.getId())) {
                        oldVar.setIsActive(false);
                        oldVar.setQuantity(0);
                    } else {
                        oldProduct.removeSize(oldVar);
                    }
                }
            }

            for (ProductSize newVar : toAdd) {
                oldProduct.addSize(newVar);
            }

            Product updatedProduct = productsDAO.save(oldProduct);

            safeLogUserAction(userId, UserActionType.UPDATE_PRODUCT,
                    String.format("ADMIN đã cập nhật sản phẩm #%d: %s (Giá từ %,.0f đ, Tổng tồn: %d)",
                            updatedProduct.getId(), updatedProduct.getName(),
                            updatedProduct.getPrice().doubleValue(), updatedProduct.getQuantity()));

            return ResponseEntity.ok(updatedProduct);
        } catch (Exception e) {
            logger.error("Error updating product {}: {}", id, e.getMessage(), e);
            return new ResponseEntity<>("Lỗi hệ thống: " + e.getMessage(), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> deleteProduct(@PathVariable("id") Integer id) {
        Optional<Product> productOpt = productsDAO.findByIdWithSizes(id);
        if (productOpt.isEmpty()) {
            return new ResponseEntity<>("Sản phẩm không tồn tại!", HttpStatus.NOT_FOUND);
        }

        Product product = productOpt.get();
        String userId = getCurrentUserId();

        boolean hasInventoryHistory = product.getSizes() != null
                && product.getSizes().stream().anyMatch(v -> v.getId() != null && inventoryTransactionDAO.existsByVariant_Id(v.getId()));

        if (hasInventoryHistory) {
            // Follow SQLDUAN.sql rule: "ngừng bán = ARCHIVED, không xóa" when product has historical transactions
            product.setProductStatus("ARCHIVED");
            if (product.getSizes() != null) {
                product.getSizes().forEach(v -> v.setIsActive(false));
            }
            productsDAO.save(product);
            safeLogUserAction(userId, UserActionType.DELETE_PRODUCT,
                    String.format("ADMIN đã chuyển sản phẩm #%d (%s) sang trạng thái ARCHIVED (lưu trữ lịch sử đơn/kho).",
                            product.getId(), product.getName()));
            return ResponseEntity.ok("Sản phẩm có lịch sử giao dịch nên đã được chuyển sang lưu trữ (Ngừng bán)!");
        }

        try {
            productsDAO.delete(product);
            productsDAO.flush();
            safeLogUserAction(userId, UserActionType.DELETE_PRODUCT,
                    String.format("ADMIN đã xóa sản phẩm #%d: %s", id, product.getName()));
            return ResponseEntity.ok("Xóa sản phẩm thành công!");
        } catch (DataIntegrityViolationException e) {
            product.setProductStatus("ARCHIVED");
            productsDAO.save(product);
            return ResponseEntity.ok("Sản phẩm có dữ liệu tham chiếu nên đã được chuyển sang trạng thái Ngừng bán!");
        }
    }

    @GetMapping("/details/{productId}")
    public List<ProductDetailDTO> getProductDetails(@PathVariable Integer productId) {
        return productService.getProductDetailsById(productId);
    }

    private String generateUniqueSlug(String rawSlug, String fallbackName, Integer currentProductId) {
        String base = (rawSlug != null && !rawSlug.trim().isEmpty())
                ? SlugUtil.toSlug(rawSlug)
                : SlugUtil.toSlug(fallbackName);
        String candidate = base;
        int suffix = 2;
        while (currentProductId == null
                ? productsDAO.existsBySlug(candidate)
                : productsDAO.existsBySlugAndIdNot(candidate, currentProductId)) {
            candidate = base + "-" + suffix++;
        }
        return candidate;
    }

    private String generateUniqueSku(String rawSku, Integer productId, String productSlug,
            String sizeName, String colorName, Integer currentVariantId, Set<String> reservedSkus) {
        String base = (rawSku != null && !rawSku.trim().isEmpty())
                ? rawSku.trim().toUpperCase()
                : SlugUtil.buildVariantSku(productId, productSlug, sizeName, colorName);
        if (base.length() > 58) base = base.substring(0, 58);
        String candidate = base;
        int suffix = 2;
        while (reservedSkus.contains(candidate)
                || (currentVariantId == null
                        ? productSizeDAO.existsBySku(candidate)
                        : productSizeDAO.existsBySkuAndIdNot(candidate, currentVariantId))) {
            candidate = base + "-" + suffix++;
        }
        reservedSkus.add(candidate);
        return candidate;
    }

    private String getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()) {
            String username = authentication.getName();
            return "anonymousUser".equals(username) ? null : username;
        }
        return null;
    }

    private void safeLogUserAction(String userId, UserActionType actionType, String message) {
        if (userId == null || userId.equals("anonymousUser")) {
            return;
        }
        try {
            userHistoryService.logUserAction(userId, actionType, message, getClientIp(), request.getHeader("User-Agent"));
        } catch (Exception e) {
            logger.warn("Failed to log user action: {}", e.getMessage());
        }
    }

    private String getClientIp() {
        String ipAddress = request.getHeader("X-Forwarded-For");
        if (ipAddress == null || ipAddress.isEmpty() || "unknown".equalsIgnoreCase(ipAddress)) {
            ipAddress = request.getRemoteAddr();
        }
        return ipAddress;
    }
}
