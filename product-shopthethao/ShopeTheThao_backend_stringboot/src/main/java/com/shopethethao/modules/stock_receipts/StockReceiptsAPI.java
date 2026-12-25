package com.shopethethao.modules.stock_receipts;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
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
import org.springframework.web.server.ResponseStatusException;

import com.shopethethao.dto.ReceiptProductDTO;
import com.shopethethao.dto.ReceiptProductRequestDTO;
import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.dto.StockReceiptDTO;
import com.shopethethao.dto.StockReceiptRequestDTO;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.brands.Brand;
import com.shopethethao.modules.inventory.InventoryTransaction;
import com.shopethethao.modules.inventory.InventoryTransactionDAO;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.productSizes.ProductSizeDAO;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.receipt_Products.ReceiptProduct;
import com.shopethethao.modules.receipt_Products.ReceiptProductDAO;
import com.shopethethao.modules.receipt_Products.ReceiptProductPK;
import com.shopethethao.modules.suppliers.Supplier;
import com.shopethethao.modules.suppliers.SupplierDAO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.CatalogCacheService;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;
import com.shopethethao.utils.VietnameseSearchUtil;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/stockReceipts")
public class StockReceiptsAPI {

    private static final Logger logger = LoggerFactory.getLogger(StockReceiptsAPI.class);

    @Autowired
    private StockReceiptsDAO stockReceiptsDAO;

    @Autowired
    private ReceiptProductDAO receiptProductDAO;

    @Autowired
    private SupplierDAO supplierDAO;

    @Autowired
    private AccountDAO accountDAO;

    @Autowired
    private ProductSizeDAO productSizeDAO;

    @Autowired
    private InventoryTransactionDAO inventoryTransactionDAO;

    @Autowired
    private UserHistoryService userHistoryService;

    @Autowired
    private CatalogCacheService catalogCacheService;

    @GetMapping("/get/all")
    public ResponseEntity<List<StockReceiptDTO>> findAll() {
        List<StockReceiptDTO> dtos = stockReceiptsDAO.findByDeletedAtIsNull(Sort.by(Sort.Order.desc("id")))
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping
    public ResponseEntity<?> findAll(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam("search") Optional<String> search,
            @RequestParam(value = "supplierId", required = false) Integer supplierId,
            @RequestParam(value = "sortBy", defaultValue = "DATE_DESC") String sortBy) {
        try {
            if (pageNo.isPresent() && pageNo.get() == 0) {
                return handleError("Trang không tồn tại", HttpStatus.NOT_FOUND);
            }

            String normSort = sortBy == null ? "DATE_DESC" : sortBy.trim().toUpperCase();
            String keyword = search.map(String::trim).orElse("");
            boolean hasSupplier = supplierId != null && supplierId > 0;
            boolean hasComputedSort = "VALUE_DESC".equals(normSort)
                    || "VALUE_ASC".equals(normSort)
                    || "QTY_DESC".equals(normSort);

            Sort sort = "DATE_ASC".equals(normSort)
                    ? Sort.by(Sort.Order.asc("id"))
                    : Sort.by(Sort.Order.desc("id"));

            Pageable pageable = PageRequest.of(
                    Math.max(0, pageNo.orElse(1) - 1),
                    Math.min(Math.max(limit.orElse(10), 1), 100),
                    sort);

            ResponseDTO<StockReceiptDTO> responseDTO = new ResponseDTO<>();
            if (!keyword.isEmpty() || hasSupplier || hasComputedSort) {
                DateTimeFormatter vnDateFmt = DateTimeFormatter.ofPattern("dd/MM/yyyy");
                List<StockReceiptDTO> matched = new ArrayList<>(
                        stockReceiptsDAO.findByDeletedAtIsNull(sort)
                                .stream()
                                .map(this::convertToDTO)
                                .filter(dto -> keyword.isEmpty() || matchesStockReceipt(dto, keyword, vnDateFmt))
                                .filter(dto -> !hasSupplier || supplierId.equals(dto.getSupplierId()))
                                .toList());

                if (hasComputedSort) {
                    Comparator<StockReceiptDTO> cmp = switch (normSort) {
                        case "VALUE_DESC" -> Comparator.comparing(this::computeReceiptTotalValue).reversed();
                        case "VALUE_ASC" -> Comparator.comparing(this::computeReceiptTotalValue);
                        case "QTY_DESC" -> Comparator.comparingInt(this::computeReceiptTotalQty).reversed();
                        default -> Comparator.comparing(dto -> dto.getId() != null ? dto.getId() : 0, Comparator.reverseOrder());
                    };
                    matched.sort(cmp);
                }

                Page<StockReceiptDTO> paged = VietnameseSearchUtil.toPage(matched, pageable);
                responseDTO.setData(paged.getContent());
                responseDTO.setTotalItems(paged.getTotalElements());
                responseDTO.setTotalPages(paged.getTotalPages());
            } else {
                Page<StockReceipt> pageResult = stockReceiptsDAO.findByDeletedAtIsNull(pageable);
                responseDTO.setData(pageResult.getContent().stream()
                        .map(this::convertToDTO)
                        .collect(Collectors.toList()));
                responseDTO.setTotalItems(pageResult.getTotalElements());
                responseDTO.setTotalPages(pageResult.getTotalPages());
            }

            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            logger.error("Error fetching stock receipts", e);
            return handleError("Lỗi máy chủ, vui lòng thử lại sau!", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private int computeReceiptTotalQty(StockReceiptDTO dto) {
        if (dto == null || dto.getReceiptProducts() == null) return 0;
        int sum = 0;
        for (ReceiptProductDTO p : dto.getReceiptProducts()) {
            if (p != null && p.getQuantity() != null) sum += p.getQuantity();
        }
        return sum;
    }

    private BigDecimal computeReceiptTotalValue(StockReceiptDTO dto) {
        if (dto == null || dto.getReceiptProducts() == null) return BigDecimal.ZERO;
        BigDecimal sum = BigDecimal.ZERO;
        for (ReceiptProductDTO p : dto.getReceiptProducts()) {
            if (p == null) continue;
            if (p.getTotalAmount() != null && p.getTotalAmount().compareTo(BigDecimal.ZERO) > 0) {
                sum = sum.add(p.getTotalAmount());
            } else if (p.getPrice() != null && p.getQuantity() != null) {
                sum = sum.add(p.getPrice().multiply(BigDecimal.valueOf(p.getQuantity())));
            }
        }
        return sum;
    }

    private boolean matchesStockReceipt(StockReceiptDTO dto, String keyword, DateTimeFormatter vnDateFmt) {
        String code = dto.getId() != null ? String.format("PNK-%04d", dto.getId()) : "";
        String dateStr = dto.getOrderDate() != null ? dto.getOrderDate().format(vnDateFmt) : "";
        if (VietnameseSearchUtil.matchesAny(
                keyword,
                dto.getId() != null ? String.valueOf(dto.getId()) : null,
                code,
                dto.getSupplierName(),
                dto.getBrandName(),
                dto.getNote(),
                dto.getCreatedByName(),
                dto.getCreatedById(),
                dateStr)) {
            return true;
        }
        if (dto.getReceiptProducts() != null) {
            for (ReceiptProductDTO p : dto.getReceiptProducts()) {
                if (VietnameseSearchUtil.matchesAny(
                        keyword,
                        p.getProductName(),
                        p.getSku(),
                        p.getSizeName(),
                        p.getColorName(),
                        p.getBrandName())) {
                    return true;
                }
            }
        }
        return false;
    }

    private StockReceiptDTO convertToDTO(StockReceipt stockReceipt) {
        StockReceiptDTO dto = new StockReceiptDTO();
        dto.setId(stockReceipt.getId());
        if (stockReceipt.getSupplier() != null) {
            dto.setSupplierName(stockReceipt.getSupplier().getName());
            dto.setSupplierId(stockReceipt.getSupplier().getId());
        }
        if (stockReceipt.getCreatedBy() != null) {
            dto.setCreatedById(stockReceipt.getCreatedBy().getId());
            dto.setCreatedByName(stockReceipt.getCreatedBy().getFullname() != null
                    ? stockReceipt.getCreatedBy().getFullname()
                    : stockReceipt.getCreatedBy().getId());
        }
        dto.setNote(stockReceipt.getNote());
        dto.setOrderDate(stockReceipt.getOrder_date() != null
                ? stockReceipt.getOrder_date().toLocalDate()
                : LocalDate.now());

        List<ReceiptProductDTO> receiptProductDTOs = stockReceipt.getReceiptProducts() != null
                ? stockReceipt.getReceiptProducts().stream()
                        .map(this::convertReceiptProductToDTO)
                        .collect(Collectors.toList())
                : new ArrayList<>();
        dto.setReceiptProducts(receiptProductDTOs);

        // Derive primary/summary brand names from received product variants
        Set<String> brandNames = new LinkedHashSet<>();
        Integer firstBrandId = null;
        for (ReceiptProduct rp : (stockReceipt.getReceiptProducts() != null ? stockReceipt.getReceiptProducts() : List.<ReceiptProduct>of())) {
            Product prod = rp.getVariant() != null ? rp.getVariant().getProduct() : null;
            Brand br = prod != null ? prod.getBrand() : null;
            if (br != null) {
                if (firstBrandId == null) firstBrandId = br.getId();
                if (br.getName() != null) brandNames.add(br.getName());
            }
        }
        dto.setBrandId(firstBrandId);
        dto.setBrandName(brandNames.isEmpty() ? "Đa thương hiệu" : String.join(", ", brandNames));

        return dto;
    }

    private ReceiptProductDTO convertReceiptProductToDTO(ReceiptProduct receiptProduct) {
        ReceiptProductDTO dto = new ReceiptProductDTO();
        ProductSize variant = receiptProduct.getVariant();
        if (variant != null) {
            dto.setVariantId(variant.getId());
            dto.setSku(variant.getSku());
            if (variant.getSize() != null) {
                dto.setSizeId(variant.getSize().getId());
                dto.setSizeName(variant.getSize().getName());
            }
            if (variant.getColor() != null) {
                dto.setColorName(variant.getColor().getName());
            }
            Product prod = variant.getProduct();
            if (prod != null) {
                dto.setProductId(prod.getId());
                dto.setProductName(prod.getName());
                if (prod.getBrand() != null) {
                    dto.setBrandName(prod.getBrand().getName());
                }
            }
        }
        dto.setQuantity(receiptProduct.getQuantity());
        dto.setPrice(receiptProduct.getPrice());
        BigDecimal resolvedTotal = receiptProduct.getTotal_amount() != null
                ? receiptProduct.getTotal_amount()
                : (receiptProduct.getPrice() != null
                        ? receiptProduct.getPrice().multiply(BigDecimal.valueOf(receiptProduct.getQuantity()))
                        : BigDecimal.ZERO);
        dto.setTotalAmount(resolvedTotal);
        return dto;
    }

    @Transactional
    @PostMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> createStockReceipt(@Valid @RequestBody StockReceiptRequestDTO request,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        try {
            if (request.getSupplierId() == null || request.getReceiptProducts() == null
                    || request.getReceiptProducts().isEmpty()) {
                return handleError("Thông tin nhà cung cấp và danh sách biến thể sản phẩm là bắt buộc.",
                        HttpStatus.BAD_REQUEST);
            }

            Supplier supplier = supplierDAO.findById(request.getSupplierId())
                    .filter(s -> s.getDeletedAt() == null)
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Không tìm thấy nhà cung cấp hợp lệ với ID: " + request.getSupplierId()));

            Account creator = accountDAO.findById(authentication.getName())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản người lập phiếu."));

            // Resolve and validate all variants first, reject soft-deleted/inactive variants
            Set<Integer> seenVariantIds = new HashSet<>();
            List<ResolvedReceiptLine> resolvedLines = new ArrayList<>();

            for (ReceiptProductRequestDTO item : request.getReceiptProducts()) {
                if (item.getQuantity() == null || item.getPrice() == null
                        || item.getQuantity() <= 0 || item.getQuantity() > 100_000
                        || item.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
                    throw new IllegalArgumentException("Số lượng (1–100.000) và đơn giá nhập phải lớn hơn 0.");
                }
                ProductSize variant = resolveVariantForReceipt(item);
                if (variant.getDeletedAt() != null || Boolean.FALSE.equals(variant.getIsActive())) {
                    throw new IllegalArgumentException("Biến thể SKU " + variant.getSku() + " đã ngừng hoạt động hoặc đã bị xóa.");
                }
                if (!seenVariantIds.add(variant.getId())) {
                    throw new IllegalArgumentException("Không được chọn trùng cùng một biến thể SKU trong một phiếu nhập.");
                }
                resolvedLines.add(new ResolvedReceiptLine(variant, item.getQuantity(), item.getPrice()));
            }
            // Deterministic variantId ASC lock ordering prevents deadlocks against checkout
            resolvedLines.sort(Comparator.comparing(l -> l.variant.getId()));

            LocalDateTime receiptTime = request.getOrderDate() != null
                    ? request.getOrderDate().atTime(LocalDateTime.now().toLocalTime())
                    : LocalDateTime.now();

            StockReceipt stockReceipt = new StockReceipt();
            stockReceipt.setSupplier(supplier);
            stockReceipt.setCreatedBy(creator);
            stockReceipt.setOrder_date(receiptTime);
            stockReceipt.setNote(request.getNote() != null ? request.getNote().trim() : null);
            StockReceipt savedStockReceipt = stockReceiptsDAO.save(stockReceipt);

            List<ReceiptProduct> receiptProducts = new ArrayList<>();
            StringBuilder logMessage = new StringBuilder();
            logMessage.append(String.format("""
                    Tạo phiếu nhập kho #%d (NCC: %s)
                    Chi tiết:
                    - Trang: Phiếu nhập kho
                    - Thao tác: Thêm mới
                    - Đối tượng: Phiếu nhập #%d — %s
                    - Ngày nhập: %s
                    - Danh sách SKU nhập:
                    """,
                    savedStockReceipt.getId(),
                    supplier.getName(),
                    savedStockReceipt.getId(),
                    supplier.getName(),
                    receiptTime.toLocalDate()));

            for (ResolvedReceiptLine line : resolvedLines) {
                ProductSize lockedVar = productSizeDAO.findByIdForUpdate(line.variant.getId()).orElse(line.variant);
                lockedVar.setQuantity(Math.addExact(lockedVar.getQuantity(), line.quantity));
                productSizeDAO.save(lockedVar);

                BigDecimal totalAmount = line.price.multiply(BigDecimal.valueOf(line.quantity));

                ReceiptProduct receiptProduct = new ReceiptProduct();
                receiptProduct.setId(new ReceiptProductPK(savedStockReceipt.getId(), lockedVar.getId()));
                receiptProduct.setStockReceipt(savedStockReceipt);
                receiptProduct.setVariant(lockedVar);
                receiptProduct.setQuantity(line.quantity);
                receiptProduct.setPrice(line.price);
                receiptProduct.setTotal_amount(totalAmount);
                receiptProducts.add(receiptProduct);

                InventoryTransaction tx = new InventoryTransaction();
                tx.setVariant(lockedVar);
                tx.setChangeQty(line.quantity);
                tx.setReason("RECEIPT");
                tx.setReceipt(savedStockReceipt);
                tx.setCreatedAt(LocalDateTime.now());
                inventoryTransactionDAO.save(tx);

                String prodLabel = (lockedVar.getProduct() != null ? lockedVar.getProduct().getName() : "SP")
                        + " (" + lockedVar.getSku() + ")";
                logMessage.append(formatProductDetail(prodLabel, line.quantity, line.price, totalAmount));
            }

            receiptProductDAO.saveAll(receiptProducts);
            savedStockReceipt.setReceiptProducts(receiptProducts);
            catalogCacheService.evict();

            userHistoryService.logUserAction(
                    authentication.getName(),
                    UserActionType.CREATE_STOCK_RECEIPT,
                    logMessage.toString(),
                    getClientIp(httpRequest),
                    getClientInfo(httpRequest));

            return ResponseEntity.ok(convertToDTO(savedStockReceipt));
        } catch (IllegalArgumentException e) {
            return handleError(e.getMessage(), HttpStatus.BAD_REQUEST);
        } catch (Exception e) {
            logger.error("Error creating stock receipt", e);
            return handleError("Không thể tạo phiếu nhập kho lúc này.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @Transactional
    @PutMapping("/{id}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> updateStockReceipt(@PathVariable("id") Integer id,
            @Valid @RequestBody StockReceiptRequestDTO request,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        try {
            if (request.getSupplierId() == null || request.getReceiptProducts() == null
                    || request.getReceiptProducts().isEmpty()) {
                return handleError("Thông tin nhà cung cấp và danh sách sản phẩm là bắt buộc.",
                        HttpStatus.BAD_REQUEST);
            }

            // VULN-H13 FIX: Lock receipt row and reject edits to soft-deleted receipts
            StockReceipt existingReceipt = stockReceiptsDAO.findByIdForUpdate(id)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "Phiếu nhập không tồn tại với ID: " + id));
            if (existingReceipt.getDeletedAt() != null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Không thể chỉnh sửa phiếu nhập kho đang nằm trong Thùng rác.");
            }

            Supplier supplier = supplierDAO.findById(request.getSupplierId())
                    .filter(s -> s.getDeletedAt() == null)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Không tìm thấy nhà cung cấp hợp lệ với ID: " + request.getSupplierId()));

            // Map old quantities by variantId so we can compute exact inventory delta
            Map<Integer, Integer> oldQtyByVariant = new HashMap<>();
            if (existingReceipt.getReceiptProducts() != null) {
                for (ReceiptProduct oldRp : existingReceipt.getReceiptProducts()) {
                    if (oldRp.getVariant() != null) {
                        oldQtyByVariant.merge(oldRp.getVariant().getId(), oldRp.getQuantity(), Integer::sum);
                    }
                }
            }

            Set<Integer> seenVariantIds = new HashSet<>();
            List<ResolvedReceiptLine> resolvedLines = new ArrayList<>();
            for (ReceiptProductRequestDTO item : request.getReceiptProducts()) {
                if (item.getQuantity() == null || item.getPrice() == null
                        || item.getQuantity() <= 0 || item.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Số lượng và đơn giá nhập của từng sản phẩm phải lớn hơn 0.");
                }
                ProductSize variant = resolveVariantForReceipt(item);
                if (!seenVariantIds.add(variant.getId())) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Không được chọn trùng cùng một biến thể SKU trong một phiếu nhập.");
                }
                resolvedLines.add(new ResolvedReceiptLine(variant, item.getQuantity(), item.getPrice()));
            }

            // Validate & apply stock deltas safely in deterministic variantId ASC order
            java.util.TreeMap<Integer, Integer> netDelta = new java.util.TreeMap<>();
            oldQtyByVariant.forEach((varId, oldQty) -> netDelta.put(varId, -oldQty));
            for (ResolvedReceiptLine line : resolvedLines) {
                netDelta.merge(line.variant.getId(), line.quantity, Math::addExact);
            }

            for (Map.Entry<Integer, Integer> entry : netDelta.entrySet()) {
                if (entry.getValue() == 0) continue;
                ProductSize lockedVar = productSizeDAO.findByIdForUpdate(entry.getKey())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                                "Biến thể SKU không tồn tại: #" + entry.getKey()));
                int updatedStock = Math.addExact(lockedVar.getQuantity(), entry.getValue());
                if (updatedStock < 0) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Không thể giảm số lượng phiếu nhập vì hàng của SKU " + lockedVar.getSku() + " đã được xuất bán!");
                }
                lockedVar.setQuantity(updatedStock);
                productSizeDAO.save(lockedVar);
            }

            // Clear old receipt lines & old receipt inventory transactions, then rebuild cleanly
            inventoryTransactionDAO.deleteByReceiptId(id);
            receiptProductDAO.deleteByStockReceiptId(id);

            StockReceipt refreshedReceipt = stockReceiptsDAO.findById(id).orElse(existingReceipt);
            refreshedReceipt.setSupplier(supplier);
            if (request.getOrderDate() != null) {
                refreshedReceipt.setOrder_date(request.getOrderDate().atStartOfDay());
            }
            refreshedReceipt.setNote(request.getNote() != null ? request.getNote().trim() : null);

            List<ReceiptProduct> updatedLines = new ArrayList<>();
            StringBuilder productDetailsLog = new StringBuilder();

            for (ResolvedReceiptLine line : resolvedLines) {
                ProductSize variant = productSizeDAO.findById(line.variant.getId()).orElse(line.variant);
                BigDecimal totalAmount = line.price.multiply(BigDecimal.valueOf(line.quantity));

                ReceiptProduct rp = new ReceiptProduct();
                rp.setId(new ReceiptProductPK(refreshedReceipt.getId(), variant.getId()));
                rp.setStockReceipt(refreshedReceipt);
                rp.setVariant(variant);
                rp.setQuantity(line.quantity);
                rp.setPrice(line.price);
                rp.setTotal_amount(totalAmount);
                rp = receiptProductDAO.save(rp);
                updatedLines.add(rp);

                InventoryTransaction tx = new InventoryTransaction();
                tx.setVariant(variant);
                tx.setChangeQty(line.quantity);
                tx.setReason("RECEIPT");
                tx.setReceipt(refreshedReceipt);
                tx.setCreatedAt(LocalDateTime.now());
                inventoryTransactionDAO.save(tx);

                String prodLabel = (variant.getProduct() != null ? variant.getProduct().getName() : "SP")
                        + " (" + variant.getSku() + ")";
                productDetailsLog.append(formatProductDetail(prodLabel, line.quantity, line.price, totalAmount));
            }

            if (refreshedReceipt.getReceiptProducts() != null) {
                refreshedReceipt.getReceiptProducts().clear();
                refreshedReceipt.getReceiptProducts().addAll(updatedLines);
            } else {
                refreshedReceipt.setReceiptProducts(updatedLines);
            }

            StockReceipt savedUpdated = stockReceiptsDAO.save(refreshedReceipt);
            catalogCacheService.evict();

            userHistoryService.logUserAction(
                    authentication.getName(),
                    UserActionType.UPDATE_STOCK_RECEIPT,
                    "Cập nhật phiếu nhập kho #" + id + "\nChi tiết:\n- Trang: Phiếu nhập kho\n- Thao tác: Chỉnh sửa\n- Đối tượng: Phiếu nhập #" + id + "\n" + productDetailsLog,
                    getClientIp(httpRequest),
                    getClientInfo(httpRequest));

            return ResponseEntity.ok(convertToDTO(savedUpdated));
        } catch (ResponseStatusException e) {
            return new ResponseEntity<>(e.getReason(), e.getStatusCode());
        } catch (Exception e) {
            logger.error("Error updating stock receipt", e);
            return handleError("Không thể cập nhật phiếu nhập kho lúc này.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @Transactional
    @DeleteMapping("/{id}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> deleteStockReceipt(@PathVariable("id") Integer id,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        try {
            // VULN-H13 FIX: Lock receipt row to prevent concurrent double-rollback of stock
            Optional<StockReceipt> existingOpt = stockReceiptsDAO.findByIdForUpdate(id);
            if (existingOpt.isEmpty()) {
                return handleError("Phiếu nhập không tồn tại!", HttpStatus.NOT_FOUND);
            }
            StockReceipt receipt = existingOpt.get();
            if (receipt.getDeletedAt() != null) {
                return handleError("Phiếu nhập kho đã nằm trong Thùng rác!", HttpStatus.BAD_REQUEST);
            }

            // Rollback received stock safely in variantId ASC order and record compensating InventoryTransaction
            if (receipt.getReceiptProducts() != null) {
                List<ReceiptProduct> sortedRps = new ArrayList<>(receipt.getReceiptProducts());
                sortedRps.sort(Comparator.comparing(rp -> rp.getVariant() != null && rp.getVariant().getId() != null
                        ? rp.getVariant().getId() : Integer.MAX_VALUE));
                for (ReceiptProduct rp : sortedRps) {
                    if (rp.getVariant() == null) continue;
                    ProductSize lockedVar = productSizeDAO.findByIdForUpdate(rp.getVariant().getId())
                            .orElse(rp.getVariant());
                    if (lockedVar.getQuantity() < rp.getQuantity()) {
                        return handleError(
                                "Không thể xóa phiếu nhập #" + id + " vì hàng của SKU " + lockedVar.getSku() + " đã được xuất bán!",
                                HttpStatus.CONFLICT);
                    }
                    lockedVar.setQuantity(lockedVar.getQuantity() - rp.getQuantity());
                    productSizeDAO.save(lockedVar);

                    InventoryTransaction tx = new InventoryTransaction();
                    tx.setVariant(lockedVar);
                    tx.setChangeQty(-rp.getQuantity());
                    tx.setReason("ADJUST");
                    tx.setReceipt(receipt);
                    tx.setCreatedAt(LocalDateTime.now());
                    inventoryTransactionDAO.save(tx);
                }
            }

            String supplierName = receipt.getSupplier() != null ? receipt.getSupplier().getName() : "N/A";
            receipt.setDeletedAt(LocalDateTime.now());
            receipt.setDeletedBy(authentication.getName());
            stockReceiptsDAO.save(receipt);
            catalogCacheService.evict();

            userHistoryService.logUserAction(
                    authentication.getName(),
                    UserActionType.DELETE_STOCK_RECEIPT,
                    AuditLogBuilder.format(
                            "Xóa phiếu nhập kho #" + id + " (NCC: " + supplierName + ") vào Thùng rác",
                            "Phiếu nhập kho",
                            "Xóa vào Thùng rác",
                            "Phiếu nhập #" + id + " — " + supplierName,
                            null,
                            null),
                    getClientIp(httpRequest),
                    getClientInfo(httpRequest));

            boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
            return ResponseEntity.ok(isAdmin
                    ? "Đã chuyển phiếu nhập kho vào Thùng rác và hoàn trả tồn kho!"
                    : "Xóa phiếu nhập kho và hoàn trả tồn kho thành công!");
        } catch (Exception e) {
            logger.error("Error deleting stock receipt", e);
            return handleError("Lỗi khi xóa phiếu nhập kho: " + e.getMessage(), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private ProductSize resolveVariantForReceipt(ReceiptProductRequestDTO item) {
        if (item.getVariantId() != null) {
            return productSizeDAO.findById(item.getVariantId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Không tìm thấy biến thể SKU với ID: " + item.getVariantId()));
        }
        if (item.getProductId() != null && item.getSizeId() != null) {
            List<ProductSize> matches = productSizeDAO.findByProductIdAndSizeId(item.getProductId(), item.getSizeId());
            if (!matches.isEmpty()) {
                return matches.get(0);
            }
        }
        if (item.getProductId() != null) {
            List<ProductSize> variants = productSizeDAO.findByProductId(item.getProductId());
            return variants.stream()
                    .filter(v -> !Boolean.FALSE.equals(v.getIsActive()))
                    .min(Comparator.comparing(ProductSize::getId))
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Sản phẩm #" + item.getProductId() + " chưa có biến thể kích cỡ SKU nào để nhập kho."));
        }
        throw new IllegalArgumentException("Vui lòng chọn sản phẩm / biến thể SKU cần nhập kho.");
    }

    private record ResolvedReceiptLine(ProductSize variant, int quantity, BigDecimal price) {}

    private static final String PRODUCT_DETAIL_FORMAT = """
            - Sản phẩm: %s
              Số lượng: %d
              Đơn giá: %,.0f
              Thành tiền: %,.0f
            """;

    private String formatProductDetail(String productName, int quantity, BigDecimal price, BigDecimal totalAmount) {
        return String.format(PRODUCT_DETAIL_FORMAT,
                productName,
                quantity,
                price.doubleValue(),
                totalAmount.doubleValue());
    }

    private ResponseEntity<String> handleError(String message, HttpStatus status) {
        logger.error(message);
        return new ResponseEntity<>(message, status);
    }

    private String getClientIp(HttpServletRequest request) {
        return request != null ? request.getRemoteAddr() : "unknown";
    }

    private String getClientInfo(HttpServletRequest request) {
        return request.getHeader("User-Agent");
    }
}
