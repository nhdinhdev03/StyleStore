package com.shopethethao.modules.products;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.dto.ProductDetailDTO;
import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.utils.VietnameseSearchUtil;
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
import com.shopethethao.service.CatalogCacheService;
import com.shopethethao.service.StorefrontCacheService;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;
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
    private HttpServletRequest request;

    @Autowired
    private ProductEmailService productEmailService;

    @Autowired
    private CatalogCacheService catalogCacheService;

    @Autowired(required = false)
    private StorefrontCacheService storefrontCacheService;

    @GetMapping("/get/all")
    public ResponseEntity<byte[]> findAll(
            @RequestHeader(value = HttpHeaders.ACCEPT_ENCODING, required = false) String acceptEncoding,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
        return StorefrontCacheService.buildResponse(
                catalogCacheService.getAllProductsPayload(),
                acceptEncoding,
                ifNoneMatch);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getProductById(
            @PathVariable Integer id,
            @RequestHeader(value = HttpHeaders.ACCEPT_ENCODING, required = false) String acceptEncoding,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean isInternal = auth != null && auth.isAuthenticated() && auth.getAuthorities() != null
                && auth.getAuthorities().stream().anyMatch(a ->
                        "ROLE_ADMIN".equals(a.getAuthority())
                        || "ROLE_MANAGER".equals(a.getAuthority())
                        || "ROLE_STAFF".equals(a.getAuthority()));
        if (!isInternal && storefrontCacheService != null) {
            StorefrontCacheService.CachedHttpPayload cachedPayload = storefrontCacheService.getOrLoadJsonOrNull(
                    StorefrontCacheService.PREFIX_PRODUCT_DETAIL + id,
                    30_000L,
                    () -> productsDAO.findByIdWithSizes(id)
                            .filter(p -> p.getDeletedAt() == null && "ACTIVE".equalsIgnoreCase(p.getProductStatus()))
                            .orElse(null));
            if (cachedPayload == null) {
                return ResponseEntity.notFound().build();
            }
            return StorefrontCacheService.buildResponse(cachedPayload, acceptEncoding, ifNoneMatch);
        }

        Optional<Product> product = productsDAO.findByIdWithSizes(id);
        if (product.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Product p = product.get();
        if (!isInternal && (p.getDeletedAt() != null || !"ACTIVE".equalsIgnoreCase(p.getProductStatus()))) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(p);
    }

    @GetMapping
    public ResponseEntity<?> findAll(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "categoryId", required = false) Integer categoryId,
            @RequestParam(value = "brandId", required = false) Integer brandId,
            @RequestParam(value = "stock", defaultValue = "ALL") String stock,
            @RequestParam(value = "sortKey", required = false) String sortKey,
            @RequestParam(value = "sortBy", defaultValue = "id") String sortBy,
            @RequestParam(value = "sortDir", defaultValue = "desc") String sortDir) {
        try {
            int pageNum = pageNo.orElse(1);
            if (pageNum < 1) {
                return new ResponseEntity<>("Trang không tồn tại", HttpStatus.NOT_FOUND);
            }
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);

            String normalizedStock = stock == null ? "ALL" : stock.trim().toUpperCase();
            String normalizedSortKey = sortKey == null ? "" : sortKey.trim().toUpperCase();

            boolean hasSearch = search != null && !search.trim().isEmpty();
            boolean hasCategory = categoryId != null && categoryId > 0;
            boolean hasBrand = brandId != null && brandId > 0;
            boolean hasStock = !normalizedStock.isEmpty() && !"ALL".equals(normalizedStock);
            boolean hasComputedSort = "PRICE_ASC".equals(normalizedSortKey)
                    || "PRICE_DESC".equals(normalizedSortKey)
                    || "STOCK_DESC".equals(normalizedSortKey)
                    || "STOCK_ASC".equals(normalizedSortKey)
                    || "NAME_ASC".equals(normalizedSortKey);

            Sort sort;
            if ("ID_ASC".equals(normalizedSortKey)) {
                sort = Sort.by("id").ascending();
            } else if ("ID_DESC".equals(normalizedSortKey)) {
                sort = Sort.by("id").descending();
            } else {
                String safeSortField = switch (sortBy) {
                    case "name", "createdAt", "updatedAt", "id" -> sortBy;
                    default -> "id";
                };
                sort = sortDir.equalsIgnoreCase("asc")
                        ? Sort.by(safeSortField).ascending()
                        : Sort.by(safeSortField).descending();
            }

            Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);
            Page<Product> page;
            if (hasSearch || hasCategory || hasBrand || hasStock || hasComputedSort) {
                String kw = hasSearch ? search.trim() : "";
                List<Product> filtered = new ArrayList<>(productsDAO.findByDeletedAtIsNull(sort).stream()
                        .filter(p -> !hasSearch || matchesProduct(p, kw))
                        .filter(p -> !hasCategory || (p.getCategorie() != null && categoryId.equals(p.getCategorie().getId())))
                        .filter(p -> !hasBrand || (p.getBrand() != null && brandId.equals(p.getBrand().getId())))
                        .filter(p -> {
                            if (!hasStock) return true;
                            int qty = getTotalProductQuantity(p);
                            return switch (normalizedStock) {
                                case "IN" -> qty > 0;
                                case "LOW" -> qty > 0 && qty <= 10;
                                case "OUT" -> qty <= 0;
                                default -> true;
                            };
                        })
                        .toList());

                if (hasComputedSort) {
                    Comparator<Product> cmp = switch (normalizedSortKey) {
                        case "NAME_ASC" -> Comparator.comparing(
                                p -> VietnameseSearchUtil.normalize(p.getName()));
                        case "PRICE_ASC" -> Comparator.comparing(this::getMinProductPrice);
                        case "PRICE_DESC" -> Comparator.comparing(this::getMinProductPrice).reversed();
                        case "STOCK_ASC" -> Comparator.comparingInt(this::getTotalProductQuantity);
                        case "STOCK_DESC" -> Comparator.comparingInt(this::getTotalProductQuantity).reversed();
                        default -> Comparator.comparing(p -> p.getId() != null ? p.getId() : 0, Comparator.reverseOrder());
                    };
                    filtered.sort(cmp);
                }
                page = VietnameseSearchUtil.toPage(filtered, pageable);
            } else {
                page = productsDAO.findByDeletedAtIsNull(pageable);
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

    private int getTotalProductQuantity(Product p) {
        if (p == null || p.getSizes() == null) return 0;
        int sum = 0;
        for (ProductSize ps : p.getSizes()) {
            if (ps != null) {
                sum += ps.getQuantity();
            }
        }
        return sum;
    }

    private BigDecimal getMinProductPrice(Product p) {
        if (p == null) return BigDecimal.ZERO;
        BigDecimal min = null;
        if (p.getSizes() != null) {
            for (ProductSize ps : p.getSizes()) {
                if (ps != null && ps.getPrice() != null && ps.getPrice().compareTo(BigDecimal.ZERO) > 0) {
                    if (min == null || ps.getPrice().compareTo(min) < 0) {
                        min = ps.getPrice();
                    }
                }
            }
        }
        return min != null ? min : BigDecimal.ZERO;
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
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @Transactional
    public ResponseEntity<?> createProductWithSizes(
            @RequestBody Product product,
            @RequestParam(value = "notify", defaultValue = "false") boolean notify) {
        try {
            // VULN-H11 FIX: Reset identity & soft-delete audit fields so STAFF cannot merge/soft-delete existing products
            product.setId(null);
            product.setDeletedAt(null);
            product.setDeletedBy(null);
            product.setPreviousStatus(null);
            // Only ADMIN/MANAGER can trigger mass notification emails
            if (notify) {
                Authentication auth = SecurityContextHolder.getContext().getAuthentication();
                boolean canBroadcast = auth != null && auth.getAuthorities() != null
                        && auth.getAuthorities().stream().anyMatch(a ->
                                "ROLE_ADMIN".equals(a.getAuthority()) || "ROLE_MANAGER".equals(a.getAuthority()));
                if (!canBroadcast) {
                    notify = false;
                }
            }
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
                    if (img == null || !isSafeProductImageUrl(img.getImageUrl())) {
                        return new ResponseEntity<>("URL hình ảnh không hợp lệ!", HttpStatus.BAD_REQUEST);
                    }
                    img.setId(null);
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
            catalogCacheService.evict();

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

            if (notify) {
                productEmailService.notifyUsersAboutNewProduct(savedProduct);
            }

            safeLogUserAction(userId, UserActionType.CREATE_PRODUCT,
                    AuditLogBuilder.format(
                            "Tạo sản phẩm mới #" + savedProduct.getId() + ": " + savedProduct.getName(),
                            "Sản phẩm",
                            "Thêm mới",
                            "#" + savedProduct.getId() + " — " + savedProduct.getName(),
                            List.of(
                                    AuditLogBuilder.kv("Danh mục", savedProduct.getCategorie() != null ? savedProduct.getCategorie().getName() : "N/A"),
                                    AuditLogBuilder.kv("Thương hiệu", savedProduct.getBrand() != null ? savedProduct.getBrand().getName() : "Không"),
                                    AuditLogBuilder.kv("Giá từ", AuditLogBuilder.formatMoney(savedProduct.getPrice())),
                                    AuditLogBuilder.kv("Số biến thể", (savedProduct.getSizes() != null ? savedProduct.getSizes().size() : 0) + " size · Tổng tồn " + savedProduct.getQuantity())),
                            null));

            return ResponseEntity.ok(savedProduct);
        } catch (Exception e) {
            logger.error("Error creating product: {}", e.getMessage(), e);
            return new ResponseEntity<>("Không thể thêm sản phẩm lúc này.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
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
            if (oldProduct.getDeletedAt() != null) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body("Không thể cập nhật sản phẩm đang nằm trong Thùng rác!");
            }
            List<String> productDiffs = new ArrayList<>();
            String oldName = oldProduct.getName();
            String oldDesc = oldProduct.getDescription();
            String oldStatus = oldProduct.getProductStatus();
            String oldCategoryName = oldProduct.getCategorie() != null ? oldProduct.getCategorie().getName() : "Trống";
            String oldBrandName = oldProduct.getBrand() != null ? oldProduct.getBrand().getName() : "Không có";
            int oldImageCount = oldProduct.getImages() != null ? oldProduct.getImages().size() : 0;

            String nextName = product.getName().trim();
            boolean nameChanged = !Objects.equals(oldName, nextName);
            if (nameChanged) {
                productDiffs.add(AuditLogBuilder.diff("Tên sản phẩm", oldName, nextName));
            }
            if (AuditLogBuilder.differs(oldDesc, product.getDescription())) {
                productDiffs.add(AuditLogBuilder.diff("Mô tả", oldDesc, product.getDescription()));
            }
            oldProduct.setName(nextName);
            oldProduct.setDescription(product.getDescription());

            if (nameChanged || (product.getSlug() != null && !product.getSlug().trim().isEmpty())) {
                oldProduct.setSlug(generateUniqueSlug(product.getSlug(), nextName, id));
            }
            if (product.getProductStatus() != null && !product.getProductStatus().trim().isEmpty()) {
                if (AuditLogBuilder.differs(oldStatus, product.getProductStatus())) {
                    productDiffs.add(AuditLogBuilder.diff("Trạng thái", oldStatus, product.getProductStatus()));
                }
                oldProduct.setProductStatus(product.getProductStatus());
            }

            if (product.getCategorie() != null && product.getCategorie().getId() != null) {
                categorieDAO.findById(product.getCategorie().getId()).ifPresent(newCat -> {
                    if (AuditLogBuilder.differs(oldCategoryName, newCat.getName())) {
                        productDiffs.add(AuditLogBuilder.diff("Danh mục", oldCategoryName, newCat.getName()));
                    }
                    oldProduct.setCategorie(newCat);
                });
            }
            if (product.getBrand() != null && product.getBrand().getId() != null && product.getBrand().getId() > 0) {
                brandDAO.findById(product.getBrand().getId()).ifPresent(newBrand -> {
                    if (AuditLogBuilder.differs(oldBrandName, newBrand.getName())) {
                        productDiffs.add(AuditLogBuilder.diff("Thương hiệu", oldBrandName, newBrand.getName()));
                    }
                    oldProduct.setBrand(newBrand);
                });
            } else if (oldProduct.getBrand() != null) {
                productDiffs.add(AuditLogBuilder.diff("Thương hiệu", oldBrandName, "Không có"));
                oldProduct.setBrand(null);
            }

            // Update images safely respecting UX_ProductImages_Primary (only 1 primary image per product)
            if (product.getImages() != null) {
                for (ProductImages img : product.getImages()) {
                    if (img == null || !isSafeProductImageUrl(img.getImageUrl())) {
                        return new ResponseEntity<>("URL hình ảnh không hợp lệ!", HttpStatus.BAD_REQUEST);
                    }
                }
                if (oldImageCount != product.getImages().size()) {
                    productDiffs.add(AuditLogBuilder.diff("Số hình ảnh", oldImageCount + " ảnh", product.getImages().size() + " ảnh"));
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
                    BigDecimal oldVarPrice = matched.getPrice();
                    int oldVarQty = matched.getQuantity();
                    int qtyDiff = safeQty - oldVarQty;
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

                    String varLabel = "Size " + sizeEntity.getName() + (colorEntity != null ? "/" + colorEntity.getName() : "");
                    if (oldVarPrice == null || oldVarPrice.compareTo(resolvedPrice) != 0) {
                        productDiffs.add(AuditLogBuilder.diff("Giá (" + varLabel + ")",
                                AuditLogBuilder.formatMoney(oldVarPrice), AuditLogBuilder.formatMoney(resolvedPrice)));
                    }
                    if (qtyDiff != 0) {
                        productDiffs.add(AuditLogBuilder.diff("Tồn kho (" + varLabel + ")", oldVarQty, safeQty));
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
                String varLabel = (newVar.getSize() != null ? newVar.getSize().getName() : "?")
                        + (newVar.getColor() != null ? "/" + newVar.getColor().getName() : "");
                productDiffs.add(AuditLogBuilder.diff("Thêm biến thể " + varLabel, "Chưa có",
                        AuditLogBuilder.formatMoney(newVar.getPrice()) + " · Tồn " + newVar.getQuantity()));
            }

            Product updatedProduct = productsDAO.save(oldProduct);
            catalogCacheService.evict();

            safeLogUserAction(userId, UserActionType.UPDATE_PRODUCT,
                    AuditLogBuilder.format(
                            "Cập nhật sản phẩm #" + updatedProduct.getId() + ": " + updatedProduct.getName(),
                            "Sản phẩm",
                            "Chỉnh sửa",
                            "#" + updatedProduct.getId() + " — " + updatedProduct.getName(),
                            List.of(
                                    AuditLogBuilder.kv("Giá hiện tại", AuditLogBuilder.formatMoney(updatedProduct.getPrice())),
                                    AuditLogBuilder.kv("Tổng tồn kho", updatedProduct.getQuantity())),
                            productDiffs));

            return ResponseEntity.ok(updatedProduct);
        } catch (Exception e) {
            logger.error("Error updating product {}: {}", id, e.getMessage(), e);
            return new ResponseEntity<>("Không thể cập nhật sản phẩm lúc này.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Transactional
    public ResponseEntity<?> deleteProduct(@PathVariable("id") Integer id) {
        Optional<Product> productOpt = productsDAO.findByIdWithSizes(id);
        if (productOpt.isEmpty()) {
            return new ResponseEntity<>("Sản phẩm không tồn tại!", HttpStatus.NOT_FOUND);
        }

        Product product = productOpt.get();
        if (product.getDeletedAt() != null) {
            return ResponseEntity.badRequest().body("Sản phẩm đã nằm trong Thùng rác!");
        }

        String userId = getCurrentUserId();
        String prevStatus = product.getProductStatus() != null ? product.getProductStatus() : "ACTIVE";
        product.setPreviousStatus(prevStatus);
        product.setProductStatus("ARCHIVED");
        product.setDeletedAt(LocalDateTime.now());
        product.setDeletedBy(userId);
        productsDAO.save(product);
        catalogCacheService.evict();

        safeLogUserAction(userId, UserActionType.DELETE_PRODUCT,
                AuditLogBuilder.format(
                        "Xóa sản phẩm #" + product.getId() + " (" + product.getName() + ") vào Thùng rác",
                        "Sản phẩm",
                        "Xóa vào Thùng rác",
                        "#" + product.getId() + " — " + product.getName(),
                        null,
                        List.of(AuditLogBuilder.diff("Trạng thái", prevStatus, "ARCHIVED"))));
        boolean isAdmin = SecurityContextHolder.getContext().getAuthentication() != null
                && SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream()
                        .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return ResponseEntity.ok(isAdmin
                ? "Đã chuyển sản phẩm vào Thùng rác (có thể khôi phục)!"
                : "Xóa sản phẩm thành công!");
    }

    @GetMapping("/details/{productId}")
    public List<ProductDetailDTO> getProductDetails(@PathVariable Integer productId) {
        return productsDAO.findProductDetailsById(productId);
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
        return request != null ? request.getRemoteAddr() : "unknown";
    }

    static boolean isSafeProductImageUrl(String rawUrl) {
        if (rawUrl == null) return false;
        String trimmed = rawUrl.trim();
        if (trimmed.isEmpty() || trimmed.length() > 1000) return false;
        for (int i = 0; i < trimmed.length(); i++) {
            char c = trimmed.charAt(i);
            if (c < 0x20 || c == 0x7F) return false;
        }
        if (trimmed.startsWith("//") || trimmed.contains("\\") || trimmed.contains("..")) return false;
        String lower = trimmed.toLowerCase(Locale.ROOT);
        if (lower.startsWith("http://") || lower.startsWith("https://")) return true;
        if (trimmed.startsWith("/")) return true;
        // Existing DB rows store bare upload filenames (e.g. "KQ6512-1.webp"); disallow ':' and whitespace to block schemes
        return trimmed.matches("^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$");
    }
}
