package com.shopethethao.modules.trash;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.brands.Brand;
import com.shopethethao.modules.brands.BrandDAO;
import com.shopethethao.modules.categories.Categorie;
import com.shopethethao.modules.categories.CategorieDAO;
import com.shopethethao.modules.comments.Comment;
import com.shopethethao.modules.comments.CommentDAO;
import com.shopethethao.modules.inventory.InventoryTransactionDAO;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.productSizes.ProductSizeDAO;
import com.shopethethao.modules.product_Attributes.ProductAttributes;
import com.shopethethao.modules.product_Attributes.ProductAttributesDAO;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.products.ProductsDAO;
import com.shopethethao.modules.receipt_Products.ReceiptProduct;
import com.shopethethao.modules.receipt_Products.ReceiptProductDAO;
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.size.Size;
import com.shopethethao.modules.size.SizeDAO;
import com.shopethethao.modules.stock_receipts.StockReceipt;
import com.shopethethao.modules.stock_receipts.StockReceiptsDAO;
import com.shopethethao.modules.suppliers.Supplier;
import com.shopethethao.modules.suppliers.SupplierDAO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.CatalogCacheService;
import com.shopethethao.service.StorefrontCacheService;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;
import com.shopethethao.utils.VietnameseSearchUtil;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.PersistenceException;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/trash")
@org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
public class TrashAPI {

    private static final org.slf4j.Logger logger = org.slf4j.LoggerFactory.getLogger(TrashAPI.class);
    private static final Set<String> VALID_PRODUCT_STATUSES = Set.of("ACTIVE", "DRAFT", "ARCHIVED");

    @Autowired
    private ProductsDAO productsDAO;

    @Autowired
    private CategorieDAO categorieDAO;

    @Autowired
    private BrandDAO brandDAO;

    @Autowired
    private SupplierDAO supplierDAO;

    @Autowired
    private SizeDAO sizeDAO;

    @Autowired
    private ProductAttributesDAO productAttributesDAO;

    @Autowired
    private ProductSizeDAO productSizeDAO;

    @Autowired
    private AccountDAO accountDAO;

    @Autowired
    private CommentDAO commentDAO;

    @Autowired
    private StockReceiptsDAO stockReceiptsDAO;

    @Autowired
    private ReceiptProductDAO receiptProductDAO;

    @Autowired
    private InventoryTransactionDAO inventoryTransactionDAO;

    @Autowired
    private UserHistoryService userHistoryService;

    @Autowired
    private CatalogCacheService catalogCacheService;

    @Autowired(required = false)
    private StorefrontCacheService storefrontCacheService;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @PersistenceContext
    private EntityManager entityManager;

    @GetMapping
    public ResponseEntity<?> listTrash(
            @RequestParam(value = "module", defaultValue = "ALL") String module,
            @RequestParam(value = "search", required = false) String search) {
        if (!isStrictAdmin()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Chỉ Quản trị viên (ADMIN) mới có quyền truy cập Thùng rác."));
        }
        try {
            List<TrashItemDTO> allItems = new ArrayList<>();
            Map<String, Integer> counts = new LinkedHashMap<>();
            counts.put("ALL", 0);
            counts.put("PRODUCTS", 0);
            counts.put("CATEGORIES", 0);
            counts.put("BRANDS", 0);
            counts.put("SUPPLIERS", 0);
            counts.put("SIZES", 0);
            counts.put("ATTRIBUTES", 0);
            counts.put("VARIANTS", 0);
            counts.put("ACCOUNTS", 0);
            counts.put("STAFF", 0);
            counts.put("COMMENTS", 0);
            counts.put("STOCK_RECEIPTS", 0);

            for (Product p : productsDAO.findByDeletedAtIsNotNullOrderByDeletedAtDesc()) {
                allItems.add(TrashItemDTO.builder()
                        .id(String.valueOf(p.getId()))
                        .module("PRODUCTS")
                        .moduleLabel("Sản phẩm")
                        .title(p.getName())
                        .subtitle(p.getSlug())
                        .previousStatus(p.getPreviousStatus())
                        .deletedAt(p.getDeletedAt())
                        .deletedBy(p.getDeletedBy())
                        .build());
                counts.merge("PRODUCTS", 1, Integer::sum);
            }

            for (Categorie c : categorieDAO.findByDeletedAtIsNotNullOrderByDeletedAtDesc()) {
                allItems.add(TrashItemDTO.builder()
                        .id(String.valueOf(c.getId()))
                        .module("CATEGORIES")
                        .moduleLabel("Danh mục")
                        .title(c.getName())
                        .subtitle(c.getSlug())
                        .previousStatus(c.getPreviousStatus())
                        .deletedAt(c.getDeletedAt())
                        .deletedBy(c.getDeletedBy())
                        .build());
                counts.merge("CATEGORIES", 1, Integer::sum);
            }

            for (Brand b : brandDAO.findByDeletedAtIsNotNullOrderByDeletedAtDesc()) {
                allItems.add(TrashItemDTO.builder()
                        .id(String.valueOf(b.getId()))
                        .module("BRANDS")
                        .moduleLabel("Thương hiệu")
                        .title(b.getName())
                        .subtitle(b.getEmail() != null ? b.getEmail() : b.getPhoneNumber())
                        .previousStatus(b.getPreviousStatus())
                        .deletedAt(b.getDeletedAt())
                        .deletedBy(b.getDeletedBy())
                        .build());
                counts.merge("BRANDS", 1, Integer::sum);
            }

            for (Supplier s : supplierDAO.findByDeletedAtIsNotNullOrderByDeletedAtDesc()) {
                allItems.add(TrashItemDTO.builder()
                        .id(String.valueOf(s.getId()))
                        .module("SUPPLIERS")
                        .moduleLabel("Nhà cung cấp")
                        .title(s.getName())
                        .subtitle(s.getPhoneNumber() != null ? s.getPhoneNumber() : s.getEmail())
                        .previousStatus(s.getPreviousStatus())
                        .deletedAt(s.getDeletedAt())
                        .deletedBy(s.getDeletedBy())
                        .build());
                counts.merge("SUPPLIERS", 1, Integer::sum);
            }

            for (Size sz : sizeDAO.findByDeletedAtIsNotNullOrderByDeletedAtDesc()) {
                allItems.add(TrashItemDTO.builder()
                        .id(String.valueOf(sz.getId()))
                        .module("SIZES")
                        .moduleLabel("Kích cỡ")
                        .title("Size " + sz.getName())
                        .subtitle("Thứ tự: " + (sz.getSortOrder() != null ? sz.getSortOrder() : 0))
                        .previousStatus(sz.getPreviousStatus())
                        .deletedAt(sz.getDeletedAt())
                        .deletedBy(sz.getDeletedBy())
                        .build());
                counts.merge("SIZES", 1, Integer::sum);
            }

            for (ProductAttributes attr : productAttributesDAO.findByDeletedAtIsNotNullOrderByDeletedAtDesc()) {
                allItems.add(TrashItemDTO.builder()
                        .id(String.valueOf(attr.getId()))
                        .module("ATTRIBUTES")
                        .moduleLabel("Thuộc tính")
                        .title(attr.getName())
                        .subtitle("Thuộc tính sản phẩm")
                        .previousStatus(attr.getPreviousStatus())
                        .deletedAt(attr.getDeletedAt())
                        .deletedBy(attr.getDeletedBy())
                        .build());
                counts.merge("ATTRIBUTES", 1, Integer::sum);
            }

            for (ProductSize ps : productSizeDAO.findByDeletedAtIsNotNullOrderByDeletedAtDesc()) {
                String prodName = ps.getProduct() != null ? ps.getProduct().getName() : "Sản phẩm";
                String sizeName = ps.getSize() != null ? ps.getSize().getName() : "N/A";
                allItems.add(TrashItemDTO.builder()
                        .id(String.valueOf(ps.getId()))
                        .module("VARIANTS")
                        .moduleLabel("Biến thể")
                        .title(prodName + " — Size " + sizeName)
                        .subtitle("SKU: " + ps.getSku() + " · Tồn: " + ps.getQuantity())
                        .previousStatus(ps.getPreviousStatus())
                        .deletedAt(ps.getDeletedAt())
                        .deletedBy(ps.getDeletedBy())
                        .build());
                counts.merge("VARIANTS", 1, Integer::sum);
            }

            for (Account acc : accountDAO.findByDeletedAtIsNotNullOrderByDeletedAtDesc()) {
                boolean isStaff = acc.getRoles() != null && acc.getRoles().stream()
                        .anyMatch(r -> r.getName() == ERole.STAFF || r.getName() == ERole.ADMIN || r.getName() == ERole.MANAGER);
                String modKey = isStaff ? "STAFF" : "ACCOUNTS";
                allItems.add(TrashItemDTO.builder()
                        .id(acc.getId())
                        .module(modKey)
                        .moduleLabel(isStaff ? "Nhân viên" : "Khách hàng")
                        .title(acc.getFullname() != null ? acc.getFullname() : acc.getId())
                        .subtitle(acc.getEmail())
                        .previousStatus(acc.getPreviousStatus())
                        .deletedAt(acc.getDeletedAt())
                        .deletedBy(acc.getDeletedBy())
                        .build());
                counts.merge(modKey, 1, Integer::sum);
            }

            for (Comment cm : commentDAO.findByDeletedAtIsNotNullOrderByDeletedAtDesc()) {
                String author = cm.getAccount() != null && cm.getAccount().getFullname() != null
                        ? cm.getAccount().getFullname()
                        : "Người dùng";
                String prod = cm.getProduct() != null ? cm.getProduct().getName() : "";
                String contentPreview = cm.getContent() != null && cm.getContent().length() > 90
                        ? cm.getContent().substring(0, 90) + "..."
                        : cm.getContent();
                allItems.add(TrashItemDTO.builder()
                        .id(String.valueOf(cm.getId()))
                        .module("COMMENTS")
                        .moduleLabel("Bình luận")
                        .title(author + (prod.isEmpty() ? "" : " · " + prod))
                        .subtitle(contentPreview)
                        .previousStatus(cm.getPreviousStatus())
                        .deletedAt(cm.getDeletedAt())
                        .deletedBy(cm.getDeletedBy())
                        .build());
                counts.merge("COMMENTS", 1, Integer::sum);
            }

            for (StockReceipt sr : stockReceiptsDAO.findByDeletedAtIsNotNullOrderByDeletedAtDesc()) {
                String supName = sr.getSupplier() != null ? sr.getSupplier().getName() : "N/A";
                allItems.add(TrashItemDTO.builder()
                        .id(String.valueOf(sr.getId()))
                        .module("STOCK_RECEIPTS")
                        .moduleLabel("Phiếu nhập kho")
                        .title("Phiếu nhập #" + sr.getId() + " — " + supName)
                        .subtitle(sr.getNote() != null && !sr.getNote().isBlank() ? sr.getNote() : "Tự động cộng lại tồn kho khi khôi phục")
                        .previousStatus(sr.getPreviousStatus())
                        .deletedAt(sr.getDeletedAt())
                        .deletedBy(sr.getDeletedBy())
                        .build());
                counts.merge("STOCK_RECEIPTS", 1, Integer::sum);
            }

            counts.put("ALL", allItems.size());

            allItems.sort(Comparator.comparing(
                    TrashItemDTO::getDeletedAt,
                    Comparator.nullsLast(Comparator.reverseOrder())));

            String normalizedModule = module != null ? module.trim().toUpperCase() : "ALL";
            String kw = search != null ? search.trim() : "";

            List<TrashItemDTO> filtered = allItems.stream()
                    .filter(item -> "ALL".equals(normalizedModule) || normalizedModule.equals(item.getModule()))
                    .filter(item -> kw.isEmpty() || VietnameseSearchUtil.matchesAny(
                            kw,
                            item.getId(),
                            item.getTitle(),
                            item.getSubtitle(),
                            item.getDeletedBy(),
                            item.getModuleLabel()))
                    .toList();

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("items", filtered);
            response.put("counts", counts);
            response.put("totalItems", filtered.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error listing trash items: ", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể tải dữ liệu Thùng rác lúc này."));
        }
    }

    @Transactional
    @PostMapping("/{module}/{id}/restore")
    public ResponseEntity<?> restoreItem(
            @PathVariable String module,
            @PathVariable String id,
            HttpServletRequest request) {
        if (!isStrictAdmin()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Chỉ Quản trị viên (ADMIN) mới có quyền khôi phục dữ liệu từ Thùng rác."));
        }
        String mod = module != null ? module.trim().toUpperCase() : "";
        String actor = getCurrentUserId();

        try {
            String restoredLabel;
            switch (mod) {
                case "PRODUCTS" -> {
                    Optional<Product> opt = productsDAO.findById(Integer.valueOf(id));
                    if (opt.isEmpty() || opt.get().getDeletedAt() == null) {
                        return notFoundInTrash();
                    }
                    Product p = opt.get();
                    String prev = p.getPreviousStatus();
                    p.setProductStatus(prev != null && VALID_PRODUCT_STATUSES.contains(prev) ? prev : "ACTIVE");
                    p.setDeletedAt(null);
                    p.setDeletedBy(null);
                    p.setPreviousStatus(null);
                    productsDAO.save(p);
                    restoredLabel = "Sản phẩm #" + p.getId() + " (" + p.getName() + ")";
                }
                case "CATEGORIES" -> {
                    Optional<Categorie> opt = categorieDAO.findById(Integer.valueOf(id));
                    if (opt.isEmpty() || opt.get().getDeletedAt() == null) {
                        return notFoundInTrash();
                    }
                    Categorie c = opt.get();
                    c.setIsActive(c.getPreviousStatus() == null || Boolean.parseBoolean(c.getPreviousStatus()));
                    c.setDeletedAt(null);
                    c.setDeletedBy(null);
                    c.setPreviousStatus(null);
                    categorieDAO.save(c);
                    restoredLabel = "Danh mục #" + c.getId() + " (" + c.getName() + ")";
                }
                case "BRANDS" -> {
                    Optional<Brand> opt = brandDAO.findById(Integer.valueOf(id));
                    if (opt.isEmpty() || opt.get().getDeletedAt() == null) {
                        return notFoundInTrash();
                    }
                    Brand b = opt.get();
                    b.setDeletedAt(null);
                    b.setDeletedBy(null);
                    b.setPreviousStatus(null);
                    brandDAO.save(b);
                    restoredLabel = "Thương hiệu #" + b.getId() + " (" + b.getName() + ")";
                }
                case "SUPPLIERS" -> {
                    Optional<Supplier> opt = supplierDAO.findById(Integer.valueOf(id));
                    if (opt.isEmpty() || opt.get().getDeletedAt() == null) {
                        return notFoundInTrash();
                    }
                    Supplier s = opt.get();
                    s.setDeletedAt(null);
                    s.setDeletedBy(null);
                    s.setPreviousStatus(null);
                    supplierDAO.save(s);
                    restoredLabel = "Nhà cung cấp #" + s.getId() + " (" + s.getName() + ")";
                }
                case "SIZES" -> {
                    Optional<Size> opt = sizeDAO.findById(Integer.valueOf(id));
                    if (opt.isEmpty() || opt.get().getDeletedAt() == null) {
                        return notFoundInTrash();
                    }
                    Size sz = opt.get();
                    sz.setDeletedAt(null);
                    sz.setDeletedBy(null);
                    sz.setPreviousStatus(null);
                    sizeDAO.save(sz);
                    restoredLabel = "Kích cỡ #" + sz.getId() + " (" + sz.getName() + ")";
                }
                case "ATTRIBUTES" -> {
                    Optional<ProductAttributes> opt = productAttributesDAO.findById(Integer.valueOf(id));
                    if (opt.isEmpty() || opt.get().getDeletedAt() == null) {
                        return notFoundInTrash();
                    }
                    ProductAttributes attr = opt.get();
                    attr.setDeletedAt(null);
                    attr.setDeletedBy(null);
                    attr.setPreviousStatus(null);
                    productAttributesDAO.save(attr);
                    restoredLabel = "Thuộc tính #" + attr.getId() + " (" + attr.getName() + ")";
                }
                case "VARIANTS" -> {
                    Optional<ProductSize> opt = productSizeDAO.findById(Integer.valueOf(id));
                    if (opt.isEmpty() || opt.get().getDeletedAt() == null) {
                        return notFoundInTrash();
                    }
                    ProductSize ps = opt.get();
                    ps.setIsActive(ps.getPreviousStatus() == null || Boolean.parseBoolean(ps.getPreviousStatus()));
                    ps.setDeletedAt(null);
                    ps.setDeletedBy(null);
                    ps.setPreviousStatus(null);
                    productSizeDAO.save(ps);
                    restoredLabel = "Biến thể SKU " + ps.getSku();
                }
                case "ACCOUNTS", "STAFF" -> {
                    Optional<Account> opt = accountDAO.findById(id);
                    if (opt.isEmpty() || opt.get().getDeletedAt() == null) {
                        return notFoundInTrash();
                    }
                    Account acc = opt.get();
                    int restoredStatus = 1;
                    if (acc.getPreviousStatus() != null) {
                        try {
                            int parsed = Integer.parseInt(acc.getPreviousStatus().trim());
                            if (parsed == 0 || parsed == 1) {
                                restoredStatus = parsed;
                            }
                        } catch (NumberFormatException ignored) {
                            restoredStatus = 1;
                        }
                    }
                    acc.setStatus(restoredStatus);
                    acc.setDeletedAt(null);
                    acc.setDeletedBy(null);
                    acc.setPreviousStatus(null);
                    accountDAO.save(acc);
                    restoredLabel = "Tài khoản #" + acc.getId() + " (" + (acc.getFullname() != null ? acc.getFullname() : acc.getId()) + ")";
                }
                case "COMMENTS" -> {
                    Optional<Comment> opt = commentDAO.findById(Integer.valueOf(id));
                    if (opt.isEmpty() || opt.get().getDeletedAt() == null) {
                        return notFoundInTrash();
                    }
                    Comment cm = opt.get();
                    cm.setIsHidden(cm.getPreviousStatus() != null && Boolean.parseBoolean(cm.getPreviousStatus()));
                    cm.setDeletedAt(null);
                    cm.setDeletedBy(null);
                    cm.setPreviousStatus(null);
                    commentDAO.save(cm);
                    restoredLabel = "Bình luận #" + cm.getId();
                }
                case "STOCK_RECEIPTS" -> {
                    Optional<StockReceipt> opt = stockReceiptsDAO.findByIdForUpdate(Integer.valueOf(id));
                    if (opt.isEmpty() || opt.get().getDeletedAt() == null) {
                        return notFoundInTrash();
                    }
                    StockReceipt sr = opt.get();
                    if (sr.getReceiptProducts() != null) {
                        List<ReceiptProduct> sortedRps = new ArrayList<>(sr.getReceiptProducts());
                        sortedRps.sort(Comparator.comparing(rp -> rp.getVariant() != null && rp.getVariant().getId() != null
                                ? rp.getVariant().getId() : Integer.MAX_VALUE));
                        for (ReceiptProduct rp : sortedRps) {
                            if (rp.getVariant() == null) continue;
                            ProductSize lockedVar = productSizeDAO.findByIdForUpdate(rp.getVariant().getId())
                                    .orElse(rp.getVariant());
                            lockedVar.setQuantity(Math.addExact(lockedVar.getQuantity(), rp.getQuantity()));
                            productSizeDAO.save(lockedVar);
                        }
                    }
                    sr.setDeletedAt(null);
                    sr.setDeletedBy(null);
                    sr.setPreviousStatus(null);
                    stockReceiptsDAO.save(sr);
                    restoredLabel = "Phiếu nhập kho #" + sr.getId();
                }
                default -> {
                    return ResponseEntity.badRequest()
                            .body(new MessageResponse("Loại dữ liệu không hợp lệ: " + module));
                }
            }

            if (catalogCacheService != null) {
                catalogCacheService.evict();
            }
            if (storefrontCacheService != null) {
                storefrontCacheService.evictAll();
            }

            if (actor != null && userHistoryService != null) {
                AuditLogBuilder.logSafely(
                        userHistoryService,
                        actor,
                        request,
                        UserActionType.RESTORE_DATA,
                        "Khôi phục từ Thùng rác: " + restoredLabel,
                        "Thùng rác hệ thống",
                        "Khôi phục",
                        restoredLabel,
                        List.of(AuditLogBuilder.kv("Phân hệ", mod)),
                        null,
                        1);
            }

            return ResponseEntity.ok(new MessageResponse("Khôi phục " + restoredLabel + " thành công!"));
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(new MessageResponse("Mã bản ghi không hợp lệ."));
        } catch (Exception e) {
            logger.error("Error restoring trash item: ", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể khôi phục dữ liệu lúc này."));
        }
    }

    @DeleteMapping("/{module}/{id}/permanent")
    public ResponseEntity<?> permanentDeleteItem(
            @PathVariable String module,
            @PathVariable String id,
            HttpServletRequest request) {
        if (!isStrictAdmin()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Chỉ Quản trị viên (ADMIN) mới được phép xóa vĩnh viễn dữ liệu."));
        }

        String mod = module != null ? module.trim().toUpperCase() : "";
        String actor = getCurrentUserId();
        String clientIp = request != null ? request.getRemoteAddr() : null;
        String userAgent = request != null ? request.getHeader("User-Agent") : null;

        try {
            // Pre-check NO_ACTION foreign key dependencies for accounts so we return a clean
            // 409 Conflict explanation instead of hitting a SQL Server FK constraint rollback.
            if ("ACCOUNTS".equals(mod) || "STAFF".equals(mod)) {
                Optional<Account> checkOpt = accountDAO.findById(id);
                if (checkOpt.isEmpty() || checkOpt.get().getDeletedAt() == null) {
                    return notFoundInTrash();
                }
                List<String> blockers = findAccountDeleteBlockers(id);
                if (!blockers.isEmpty()) {
                    String blockedMsg = "Không thể xóa vĩnh viễn tài khoản #" + id
                            + " vì đang liên kết với: " + String.join(", ", blockers)
                            + ". Vui lòng giữ trong Thùng rác hoặc khóa tài khoản để bảo toàn dữ liệu.";
                    if (actor != null && userHistoryService != null) {
                        userHistoryService.logUserActionSafely(
                                actor,
                                UserActionType.PERMANENT_DELETE_DATA,
                                "Chặn xóa vĩnh viễn tài khoản #" + id + " (" + String.join(", ", blockers) + ")",
                                clientIp,
                                userAgent,
                                0);
                    }
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                            .body(new MessageResponse(blockedMsg));
                }
            }

            // Run delete inside an explicit TransactionTemplate so any FK DataIntegrityViolationException
            // rolls back cleanly inside catch instead of throwing UnexpectedRollbackException (HTTP 500).
            TransactionTemplate txTemplate = new TransactionTemplate(transactionManager);
            String deletedLabel = txTemplate.execute(status -> {
                switch (mod) {
                    case "PRODUCTS" -> {
                        Integer pid = Integer.valueOf(id);
                        Optional<Product> opt = productsDAO.findById(pid);
                        if (opt.isEmpty() || opt.get().getDeletedAt() == null) return null;
                        String label = "Sản phẩm #" + pid + " (" + opt.get().getName() + ")";
                        productsDAO.delete(opt.get());
                        productsDAO.flush();
                        return label;
                    }
                    case "CATEGORIES" -> {
                        Integer cid = Integer.valueOf(id);
                        Optional<Categorie> opt = categorieDAO.findById(cid);
                        if (opt.isEmpty() || opt.get().getDeletedAt() == null) return null;
                        String label = "Danh mục #" + cid + " (" + opt.get().getName() + ")";
                        categorieDAO.deleteById(cid);
                        categorieDAO.flush();
                        return label;
                    }
                    case "BRANDS" -> {
                        Integer bid = Integer.valueOf(id);
                        Optional<Brand> opt = brandDAO.findById(bid);
                        if (opt.isEmpty() || opt.get().getDeletedAt() == null) return null;
                        String label = "Thương hiệu #" + bid + " (" + opt.get().getName() + ")";
                        brandDAO.deleteById(bid);
                        brandDAO.flush();
                        return label;
                    }
                    case "SUPPLIERS" -> {
                        Integer sid = Integer.valueOf(id);
                        Optional<Supplier> opt = supplierDAO.findById(sid);
                        if (opt.isEmpty() || opt.get().getDeletedAt() == null) return null;
                        String label = "Nhà cung cấp #" + sid + " (" + opt.get().getName() + ")";
                        supplierDAO.deleteById(sid);
                        supplierDAO.flush();
                        return label;
                    }
                    case "SIZES" -> {
                        Integer szId = Integer.valueOf(id);
                        Optional<Size> opt = sizeDAO.findById(szId);
                        if (opt.isEmpty() || opt.get().getDeletedAt() == null) return null;
                        String label = "Kích cỡ #" + szId + " (" + opt.get().getName() + ")";
                        sizeDAO.deleteById(szId);
                        sizeDAO.flush();
                        return label;
                    }
                    case "ATTRIBUTES" -> {
                        Integer aid = Integer.valueOf(id);
                        Optional<ProductAttributes> opt = productAttributesDAO.findById(aid);
                        if (opt.isEmpty() || opt.get().getDeletedAt() == null) return null;
                        String label = "Thuộc tính #" + aid + " (" + opt.get().getName() + ")";
                        productAttributesDAO.deleteById(aid);
                        productAttributesDAO.flush();
                        return label;
                    }
                    case "VARIANTS" -> {
                        Integer vid = Integer.valueOf(id);
                        Optional<ProductSize> opt = productSizeDAO.findById(vid);
                        if (opt.isEmpty() || opt.get().getDeletedAt() == null) return null;
                        String label = "Biến thể SKU " + opt.get().getSku();
                        productSizeDAO.deleteById(vid);
                        productSizeDAO.flush();
                        return label;
                    }
                    case "ACCOUNTS", "STAFF" -> {
                        Optional<Account> opt = accountDAO.findById(id);
                        if (opt.isEmpty() || opt.get().getDeletedAt() == null) return null;
                        String label = "Tài khoản #" + id;
                        accountDAO.deleteById(id);
                        accountDAO.flush();
                        return label;
                    }
                    case "COMMENTS" -> {
                        Integer cmId = Integer.valueOf(id);
                        Optional<Comment> opt = commentDAO.findById(cmId);
                        if (opt.isEmpty() || opt.get().getDeletedAt() == null) return null;
                        String label = "Bình luận #" + cmId;
                        commentDAO.deleteById(cmId);
                        commentDAO.flush();
                        return label;
                    }
                    case "STOCK_RECEIPTS" -> {
                        Integer srId = Integer.valueOf(id);
                        Optional<StockReceipt> opt = stockReceiptsDAO.findById(srId);
                        if (opt.isEmpty() || opt.get().getDeletedAt() == null) return null;
                        String label = "Phiếu nhập kho #" + srId;
                        inventoryTransactionDAO.deleteByReceiptId(srId);
                        receiptProductDAO.deleteByStockReceiptId(srId);
                        stockReceiptsDAO.deleteById(srId);
                        stockReceiptsDAO.flush();
                        return label;
                    }
                    default -> throw new IllegalArgumentException("Loại dữ liệu không hợp lệ: " + module);
                }
            });

            if (deletedLabel == null) {
                return notFoundInTrash();
            }

            if (catalogCacheService != null) {
                catalogCacheService.evict();
            }
            if (storefrontCacheService != null) {
                storefrontCacheService.evictAll();
            }

            if (actor != null && userHistoryService != null) {
                AuditLogBuilder.logSafely(
                        userHistoryService,
                        actor,
                        request,
                        UserActionType.PERMANENT_DELETE_DATA,
                        "Xóa vĩnh viễn khỏi Thùng rác: " + deletedLabel,
                        "Thùng rác hệ thống",
                        "Xóa vĩnh viễn",
                        deletedLabel,
                        List.of(AuditLogBuilder.kv("Phân hệ", mod)),
                        null,
                        1);
            }

            return ResponseEntity.ok(new MessageResponse("Đã xóa vĩnh viễn " + deletedLabel + "."));
        } catch (IllegalArgumentException e) {
            String msg = e instanceof NumberFormatException
                    ? "Mã bản ghi không hợp lệ."
                    : e.getMessage();
            return ResponseEntity.badRequest().body(new MessageResponse(msg));
        } catch (DataIntegrityViolationException | PersistenceException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new MessageResponse("Không thể xóa vĩnh viễn vì dữ liệu đang được liên kết với đơn hàng hoặc lịch sử hệ thống."));
        } catch (Exception e) {
            logger.error("Error permanently deleting trash item {}#{}: ", mod, id, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể xóa vĩnh viễn dữ liệu lúc này."));
        }
    }

    private List<String> findAccountDeleteBlockers(String accountId) {
        List<String> blockers = new ArrayList<>();
        long invoices = countByQuery("SELECT COUNT(1) FROM dbo.Invoices WHERE user_id = :id", accountId);
        if (invoices > 0) blockers.add(invoices + " hóa đơn");
        long statusHistory = countByQuery("SELECT COUNT(1) FROM dbo.Invoice_Status_History WHERE changed_by = :id", accountId);
        if (statusHistory > 0) blockers.add(statusHistory + " lịch sử trạng thái đơn");
        long stockReceipts = countByQuery("SELECT COUNT(1) FROM dbo.Stock_Receipts WHERE created_by = :id", accountId);
        if (stockReceipts > 0) blockers.add(stockReceipts + " phiếu nhập kho");
        long comments = countByQuery("SELECT COUNT(1) FROM dbo.Comments WHERE user_id = :id", accountId);
        if (comments > 0) blockers.add(comments + " bình luận");
        long lockReasons = countByQuery("SELECT COUNT(1) FROM dbo.lock_reasons WHERE account_id = :id", accountId);
        if (lockReasons > 0) blockers.add(lockReasons + " lịch sử khóa tài khoản");
        long userHistories = countByQuery("SELECT COUNT(1) FROM dbo.UserHistory WHERE user_id = :id", accountId);
        if (userHistories > 0) blockers.add(userHistories + " nhật ký hoạt động");
        return blockers;
    }

    private long countByQuery(String sql, String id) {
        Object result = entityManager.createNativeQuery(sql)
                .setParameter("id", id)
                .getSingleResult();
        return result instanceof Number n ? n.longValue() : 0L;
    }

    private ResponseEntity<MessageResponse> notFoundInTrash() {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new MessageResponse("Không tìm thấy bản ghi trong Thùng rác."));
    }

    private String getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())) {
            return auth.getName();
        }
        return null;
    }

    private boolean isStrictAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return false;
        return auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
