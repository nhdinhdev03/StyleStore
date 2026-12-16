package com.shopethethao.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.shopethethao.dto.CreateInvoiceRequest;
import com.shopethethao.dto.DetailedInvoicesDTO;
import com.shopethethao.dto.InvoiceAllDTO;
import com.shopethethao.dto.SizeDTO;
import com.shopethethao.dto.UpdateStatusRequest;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.cancelReason.CancelReason;
import com.shopethethao.modules.cancelReason.CancelReasonDAO;
import com.shopethethao.modules.detailed_invoices.DetailedInvoices;
import com.shopethethao.modules.detailed_invoices.DetailedInvoicesDAO;
import com.shopethethao.modules.invoices.Invoice;
import com.shopethethao.modules.invoices.InvoiceDAO;
import com.shopethethao.modules.invoices.InvoiceStatus;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.productSizes.ProductSizeDAO;
import com.shopethethao.modules.product_Images.ProductImages;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.products.ProductsDAO;
import com.shopethethao.modules.size.Size;
import com.shopethethao.modules.size.SizeDAO;

@Service
public class OrderCheckoutService {

    private static final Logger logger = LoggerFactory.getLogger(OrderCheckoutService.class);

    private static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("500000");
    private static final BigDecimal STANDARD_SHIPPING_FEE = new BigDecimal("30000");
    private static final long IDEMPOTENCY_TTL_MILLIS = 30L * 60L * 1000L;
    private static final int MAX_IDEMPOTENCY_CACHE_SIZE = 2000;

    private final ConcurrentHashMap<String, IdempotencyRecord> idempotencyCache = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Object> idempotencyLocks = new ConcurrentHashMap<>();

    @Autowired
    private AccountDAO accountDAO;

    @Autowired
    private ProductsDAO productsDAO;

    @Autowired
    private ProductSizeDAO productSizeDAO;

    @Autowired
    private InvoiceDAO invoiceDAO;

    @Autowired
    private DetailedInvoicesDAO detailedInvoicesDAO;

    @Autowired
    private CancelReasonDAO cancelReasonDAO;

    @Autowired
    private SizeDAO sizeDAO;

    @Autowired
    private TransactionTemplate transactionTemplate;

    public InvoiceAllDTO createOrderIdempotent(String userId, CreateInvoiceRequest request, String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.trim().isEmpty()) {
            return transactionTemplate.execute(status -> createOrderInternal(userId, request));
        }

        String normalizedKey = userId + "::" + idempotencyKey.trim();
        evictExpiredIdempotencyRecords();

        Object lock = idempotencyLocks.computeIfAbsent(normalizedKey, k -> new Object());
        synchronized (lock) {
            try {
                IdempotencyRecord existing = idempotencyCache.get(normalizedKey);
                if (existing != null && !existing.isExpired()) {
                    logger.info("Idempotent checkout hit for key {}, returning invoice #{}",
                            normalizedKey, existing.response.getId());
                    return existing.response;
                }

                InvoiceAllDTO created = transactionTemplate.execute(status -> createOrderInternal(userId, request));
                if (idempotencyCache.size() >= MAX_IDEMPOTENCY_CACHE_SIZE) {
                    idempotencyCache.clear();
                }
                idempotencyCache.put(normalizedKey, new IdempotencyRecord(created,
                        Instant.now().toEpochMilli() + IDEMPOTENCY_TTL_MILLIS));
                return created;
            } finally {
                idempotencyLocks.remove(normalizedKey, lock);
            }
        }
    }

    @Transactional(rollbackFor = Exception.class)
    public InvoiceAllDTO createOrderInternal(String userId, CreateInvoiceRequest request) {
        Account customer = accountDAO.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy tài khoản người dùng."));

        if (customer.getStatus() != null && customer.getStatus() == 0) {
            throw new AccessDeniedException("Tài khoản đã bị khóa và không thể đặt hàng.");
        }

        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException("Giỏ hàng không được để trống.");
        }

        // Consolidate duplicate (productId, size) lines and sort deterministically to prevent lock deadlocks
        Map<String, CreateInvoiceRequest.OrderItemRequest> mergedItems = new LinkedHashMap<>();
        for (CreateInvoiceRequest.OrderItemRequest item : request.getItems()) {
            if (item.getProductId() == null || item.getQuantity() <= 0) {
                throw new IllegalArgumentException("Thông tin sản phẩm hoặc số lượng không hợp lệ.");
            }
            String key = item.getProductId() + ":"
                    + (item.getSizeId() != null ? "id_" + item.getSizeId()
                    : "name_" + (item.getSizeName() != null ? item.getSizeName().trim().toLowerCase() : ""));
            mergedItems.merge(key, copyItem(item), (existing, incoming) -> {
                existing.setQuantity(existing.getQuantity() + incoming.getQuantity());
                return existing;
            });
        }

        List<CreateInvoiceRequest.OrderItemRequest> sortedItems = new ArrayList<>(mergedItems.values());
        sortedItems.sort(Comparator
                .comparing(CreateInvoiceRequest.OrderItemRequest::getProductId)
                .thenComparing(i -> i.getSizeId() != null ? i.getSizeId() : Integer.MAX_VALUE)
                .thenComparing(i -> i.getSizeName() != null ? i.getSizeName() : ""));

        BigDecimal subtotal = BigDecimal.ZERO;
        List<PreparedLine> preparedLines = new ArrayList<>();
        Set<Integer> touchedProductIds = new HashSet<>();

        for (CreateInvoiceRequest.OrderItemRequest item : sortedItems) {
            Optional<ProductSize> lockedSizeOpt = tryResolveAndLockProductSize(item);

            if (lockedSizeOpt.isPresent()) {
                ProductSize lockedSize = lockedSizeOpt.get();
                Product product = lockedSize.getProduct();

                if (Boolean.FALSE.equals(product.getStatus())) {
                    throw new IllegalStateException("Sản phẩm '" + product.getName() + "' hiện đã ngừng kinh doanh.");
                }
                if (lockedSize.getQuantity() < item.getQuantity()) {
                    throw new IllegalStateException(String.format(
                            "Sản phẩm '%s' (Size %s) không đủ tồn kho (còn %d, yêu cầu %d).",
                            product.getName(),
                            lockedSize.getSize() != null ? lockedSize.getSize().getName() : "N/A",
                            lockedSize.getQuantity(),
                            item.getQuantity()));
                }

                // Server-authoritative pricing: NEVER trust client-submitted price
                BigDecimal unitPrice = resolveAuthoritativePrice(product, lockedSize);
                BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
                subtotal = subtotal.add(lineTotal);

                // Deduct size stock atomically inside transaction
                lockedSize.setQuantity(lockedSize.getQuantity() - item.getQuantity());
                productSizeDAO.save(lockedSize);
                touchedProductIds.add(product.getId());

                preparedLines.add(new PreparedLine(product, lockedSize.getSize(), item.getQuantity(), unitPrice));
            } else {
                // Base-product inventory mode (for products with no Product_Sizes variant rows yet)
                List<ProductSize> existingVariants = productSizeDAO.findByProductId(item.getProductId());
                if (!existingVariants.isEmpty()) {
                    throw new IllegalArgumentException(
                            "Không tìm thấy kích cỡ hợp lệ cho sản phẩm #" + item.getProductId() + ".");
                }
                Product lockedProduct = productsDAO.findByIdForUpdate(item.getProductId())
                        .orElseThrow(() -> new NoSuchElementException(
                                "Không tìm thấy sản phẩm #" + item.getProductId() + "."));

                if (Boolean.FALSE.equals(lockedProduct.getStatus())) {
                    throw new IllegalStateException("Sản phẩm '" + lockedProduct.getName() + "' hiện đã ngừng kinh doanh.");
                }
                if (lockedProduct.getQuantity() < item.getQuantity()) {
                    throw new IllegalStateException(String.format(
                            "Sản phẩm '%s' không đủ tồn kho (còn %d, yêu cầu %d).",
                            lockedProduct.getName(),
                            lockedProduct.getQuantity(),
                            item.getQuantity()));
                }

                BigDecimal unitPrice = resolveAuthoritativePrice(lockedProduct, null);
                BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
                subtotal = subtotal.add(lineTotal);

                lockedProduct.setQuantity(lockedProduct.getQuantity() - item.getQuantity());
                productsDAO.save(lockedProduct);

                Size fallbackSize = resolveFallbackSize(item);
                preparedLines.add(new PreparedLine(lockedProduct, fallbackSize, item.getQuantity(), unitPrice));
            }
        }

        // Recalculate aggregate stock on each touched Product
        for (Integer productId : touchedProductIds) {
            recalculateProductStock(productId);
        }

        // Server-authoritative voucher & shipping calculation
        BigDecimal discount = calculateServerVoucherDiscount(request.getCouponCode(), subtotal);
        BigDecimal shippingFee = subtotal.compareTo(FREE_SHIPPING_THRESHOLD) >= 0
                ? BigDecimal.ZERO
                : STANDARD_SHIPPING_FEE;
        BigDecimal totalAmount = subtotal.subtract(discount).add(shippingFee).max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);

        String finalNote = buildNoteWithCoupon(request.getNote(), request.getCouponCode(), discount);
        String paymentMethod = truncate(request.getPaymentMethod().trim(), 200);

        Invoice invoice = new Invoice();
        invoice.setUser(customer);
        invoice.setOrderDate(LocalDateTime.now());
        invoice.setAddress(truncate(request.getAddress().trim(), 200));
        invoice.setNote(truncate(finalNote, 200));
        invoice.setStatus(InvoiceStatus.PENDING);
        invoice.setTotalAmount(totalAmount);

        Invoice savedInvoice = invoiceDAO.save(invoice);

        List<DetailedInvoices> savedDetails = new ArrayList<>();
        for (PreparedLine line : preparedLines) {
            DetailedInvoices detail = new DetailedInvoices();
            detail.setInvoice(savedInvoice);
            detail.setProduct(line.product);
            detail.setSize(line.size);
            detail.setQuantity(line.quantity);
            detail.setUnitPrice(line.unitPrice.setScale(2, RoundingMode.HALF_UP));
            detail.setPaymentMethod(paymentMethod);
            savedDetails.add(detailedInvoicesDAO.save(detail));
        }

        return mapInvoiceToDetailDTO(savedInvoice, savedDetails);
    }

    @Transactional(rollbackFor = Exception.class)
    public void updateInvoiceStatus(
            Integer invoiceId,
            UpdateStatusRequest request,
            String currentUserId,
            boolean isStaffOrAdmin) {

        if (request == null || request.getStatus() == null) {
            throw new IllegalArgumentException("Trạng thái hóa đơn không được để trống.");
        }

        Invoice invoice = invoiceDAO.findById(invoiceId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy hóa đơn với ID: " + invoiceId));

        InvoiceStatus currentStatus = invoice.getStatus();
        InvoiceStatus targetStatus = request.getStatus();

        // Authorization check: customers may only cancel their own PENDING orders
        if (!isStaffOrAdmin) {
            boolean isOwner = invoice.getUser() != null
                    && invoice.getUser().getId().equals(currentUserId);
            if (!isOwner) {
                throw new AccessDeniedException("Bạn không có quyền thao tác trên đơn hàng này.");
            }
            if (currentStatus != InvoiceStatus.PENDING || targetStatus != InvoiceStatus.CANCELLED) {
                throw new AccessDeniedException("Khách hàng chỉ có thể hủy đơn hàng đang chờ xác nhận.");
            }
        }

        if (!isValidStatusTransition(currentStatus, targetStatus)) {
            throw new IllegalArgumentException(
                    "Không thể chuyển từ trạng thái " + currentStatus + " sang " + targetStatus);
        }

        if (targetStatus == InvoiceStatus.CANCELLED) {
            if (request.getCancelReasonId() == null) {
                throw new IllegalArgumentException("Vui lòng cung cấp lý do hủy đơn hàng.");
            }
            CancelReason cancelReason = cancelReasonDAO.findById(request.getCancelReasonId())
                    .orElseThrow(() -> new NoSuchElementException(
                            "Không tìm thấy lý do hủy với ID: " + request.getCancelReasonId()));
            invoice.setCancelReason(cancelReason);

            // Restore inventory atomically ONCE (CANCELLED is terminal, so never double-restored)
            restoreStockForCancelledInvoice(invoice.getId());
        } else {
            invoice.setCancelReason(null);
        }

        if (request.getNote() != null && !request.getNote().trim().isEmpty()) {
            invoice.setNote(truncate(request.getNote().trim(), 200));
        }

        invoice.setStatus(targetStatus);
        invoiceDAO.save(invoice);
    }

    public InvoiceAllDTO mapInvoiceToDetailDTO(Invoice invoice, List<DetailedInvoices> details) {
        InvoiceAllDTO dto = new InvoiceAllDTO();
        dto.setId(invoice.getId());
        dto.setOrderDate(invoice.getOrderDate());
        dto.setAddress(invoice.getAddress());
        dto.setStatus(invoice.getStatus().toString());
        dto.setNote(invoice.getNote());
        dto.setTotalAmount(invoice.getTotalAmount());
        if (invoice.getUser() != null) {
            dto.setUserId(invoice.getUser().getId());
            dto.setFullnames(invoice.getUser().getFullname());
        }
        dto.setCancelReason(invoice.getCancelReason() != null ? invoice.getCancelReason().getReason() : null);

        List<DetailedInvoicesDTO> detailDTOs = details.stream().map(detailedInvoice -> {
            DetailedInvoicesDTO d = new DetailedInvoicesDTO();
            d.setId(detailedInvoice.getId());
            d.setInvoiceId(invoice.getId());
            if (detailedInvoice.getProduct() != null) {
                d.setProductId(detailedInvoice.getProduct().getId());
                d.setProductName(detailedInvoice.getProduct().getName());
                if (detailedInvoice.getProduct().getImages() != null) {
                    d.setProductImages(detailedInvoice.getProduct().getImages().stream()
                            .map(ProductImages::getImageUrl)
                            .collect(Collectors.toList()));
                }
                if (detailedInvoice.getProduct().getSizes() != null) {
                    d.setProductSizes(detailedInvoice.getProduct().getSizes().stream()
                            .map(ps -> {
                                SizeDTO s = new SizeDTO();
                                s.setId(ps.getSize() != null ? ps.getSize().getId() : null);
                                s.setName(ps.getSize() != null ? ps.getSize().getName() : null);
                                s.setQuantity(ps.getQuantity());
                                s.setPrice(ps.getPrice());
                                return s;
                            })
                            .collect(Collectors.toList()));
                }
            }
            d.setQuantity(detailedInvoice.getQuantity());
            d.setUnitPrice(detailedInvoice.getUnitPrice());
            if (detailedInvoice.getUnitPrice() != null) {
                d.setLineTotal(detailedInvoice.getUnitPrice()
                        .multiply(BigDecimal.valueOf(detailedInvoice.getQuantity())));
            }
            d.setPaymentMethod(detailedInvoice.getPaymentMethod());
            if (detailedInvoice.getSize() != null) {
                d.setSelectedSize(detailedInvoice.getSize().getName());
            }
            return d;
        }).collect(Collectors.toList());

        dto.setDetailedInvoices(detailDTOs);
        return dto;
    }

    public BigDecimal calculateServerVoucherDiscount(String couponCode, BigDecimal subtotal) {
        if (couponCode == null || couponCode.trim().isEmpty()) {
            return BigDecimal.ZERO;
        }
        String normalized = couponCode.trim().toUpperCase();
        switch (normalized) {
            case "SPORT10":
                if (subtotal.compareTo(new BigDecimal("500000")) < 0) {
                    throw new IllegalArgumentException("Mã SPORT10 chỉ áp dụng cho đơn từ 500.000đ.");
                }
                return subtotal.multiply(new BigDecimal("0.10")).setScale(0, RoundingMode.HALF_UP);
            case "STYLESTORE15":
                if (subtotal.compareTo(new BigDecimal("1500000")) < 0) {
                    throw new IllegalArgumentException("Mã STYLESTORE15 chỉ áp dụng cho đơn từ 1.500.000đ.");
                }
                return subtotal.multiply(new BigDecimal("0.15")).setScale(0, RoundingMode.HALF_UP);
            case "RUN20":
                if (subtotal.compareTo(new BigDecimal("3000000")) < 0) {
                    throw new IllegalArgumentException("Mã RUN20 chỉ áp dụng cho đơn từ 3.000.000đ.");
                }
                return subtotal.multiply(new BigDecimal("0.20")).setScale(0, RoundingMode.HALF_UP);
            default:
                throw new IllegalArgumentException("Mã giảm giá '" + normalized + "' không hợp lệ hoặc đã hết hạn.");
        }
    }

    private void restoreStockForCancelledInvoice(Integer invoiceId) {
        List<DetailedInvoices> details = detailedInvoicesDAO.findByInvoiceId(invoiceId);
        Set<Integer> touchedProducts = new HashSet<>();

        for (DetailedInvoices detail : details) {
            if (detail.getProduct() == null) {
                continue;
            }
            Integer productId = detail.getProduct().getId();
            Integer sizeId = detail.getSize() != null ? detail.getSize().getId() : null;
            Optional<ProductSize> lockedOpt = sizeId != null
                    ? productSizeDAO.findByProductIdAndSizeIdForUpdate(productId, sizeId)
                    : Optional.empty();
            if (lockedOpt.isPresent()) {
                ProductSize ps = lockedOpt.get();
                ps.setQuantity(ps.getQuantity() + detail.getQuantity());
                productSizeDAO.save(ps);
                touchedProducts.add(productId);
            } else {
                // Base-product inventory restoration
                productsDAO.findByIdForUpdate(productId).ifPresent(product -> {
                    product.setQuantity(product.getQuantity() + detail.getQuantity());
                    productsDAO.save(product);
                });
            }
        }

        for (Integer productId : touchedProducts) {
            recalculateProductStock(productId);
        }
    }

    private void recalculateProductStock(Integer productId) {
        List<ProductSize> allSizes = productSizeDAO.findByProductId(productId);
        int totalQty = allSizes.stream().mapToInt(ProductSize::getQuantity).sum();
        productsDAO.findById(productId).ifPresent(product -> {
            product.setQuantity(totalQty);
            productsDAO.save(product);
        });
    }

    private Optional<ProductSize> tryResolveAndLockProductSize(CreateInvoiceRequest.OrderItemRequest item) {
        if (item.getSizeId() != null) {
            Optional<ProductSize> byId = productSizeDAO.findByProductIdAndSizeIdForUpdate(
                    item.getProductId(), item.getSizeId());
            if (byId.isPresent()) {
                return byId;
            }
        }
        if (item.getSizeName() != null && !item.getSizeName().trim().isEmpty()) {
            Optional<ProductSize> byName = productSizeDAO.findByProductIdAndSizeNameForUpdate(
                    item.getProductId(), item.getSizeName().trim());
            if (byName.isPresent()) {
                return byName;
            }
        }
        return Optional.empty();
    }

    private Size resolveFallbackSize(CreateInvoiceRequest.OrderItemRequest item) {
        if (item.getSizeId() != null) {
            Optional<Size> byId = sizeDAO.findById(item.getSizeId());
            if (byId.isPresent()) return byId.get();
        }
        if (item.getSizeName() != null && !item.getSizeName().trim().isEmpty()) {
            Optional<Size> byName = sizeDAO.findByName(item.getSizeName().trim());
            if (byName.isPresent()) return byName.get();
        }
        return sizeDAO.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("Hệ thống chưa có kích cỡ mặc định trong bảng Sizes."));
    }

    private BigDecimal resolveAuthoritativePrice(Product product, ProductSize productSize) {
        if (productSize != null && productSize.getPrice() != null
                && productSize.getPrice().compareTo(BigDecimal.ZERO) > 0) {
            return productSize.getPrice();
        }
        if (product.getPrice() != null && product.getPrice().compareTo(BigDecimal.ZERO) > 0) {
            return product.getPrice();
        }
        throw new IllegalStateException("Sản phẩm '" + product.getName() + "' chưa có giá bán hợp lệ.");
    }

    private boolean isValidStatusTransition(InvoiceStatus currentStatus, InvoiceStatus newStatus) {
        if (currentStatus == null || newStatus == null || currentStatus == newStatus) {
            return false;
        }
        switch (currentStatus) {
            case PENDING:
                return newStatus == InvoiceStatus.SHIPPING || newStatus == InvoiceStatus.CANCELLED;
            case SHIPPING:
                return newStatus == InvoiceStatus.DELIVERED || newStatus == InvoiceStatus.CANCELLED;
            case DELIVERED:
            case CANCELLED:
            default:
                return false;
        }
    }

    private String buildNoteWithCoupon(String note, String couponCode, BigDecimal discount) {
        String base = note != null ? note.trim() : "";
        if (couponCode != null && !couponCode.trim().isEmpty() && discount.compareTo(BigDecimal.ZERO) > 0) {
            String couponNote = "Voucher: " + couponCode.trim().toUpperCase() + " (-" + discount.toPlainString() + "đ)";
            return base.isEmpty() ? couponNote : base + " | " + couponNote;
        }
        return base;
    }

    private String truncate(String value, int maxLen) {
        if (value == null) return null;
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }

    private CreateInvoiceRequest.OrderItemRequest copyItem(CreateInvoiceRequest.OrderItemRequest src) {
        CreateInvoiceRequest.OrderItemRequest copy = new CreateInvoiceRequest.OrderItemRequest();
        copy.setProductId(src.getProductId());
        copy.setSizeId(src.getSizeId());
        copy.setSizeName(src.getSizeName());
        copy.setQuantity(src.getQuantity());
        return copy;
    }

    private void evictExpiredIdempotencyRecords() {
        long now = Instant.now().toEpochMilli();
        idempotencyCache.entrySet().removeIf(entry -> entry.getValue().expiresAtMillis <= now);
    }

    private static class PreparedLine {
        final Product product;
        final Size size;
        final int quantity;
        final BigDecimal unitPrice;

        PreparedLine(Product product, Size size, int quantity, BigDecimal unitPrice) {
            this.product = product;
            this.size = size;
            this.quantity = quantity;
            this.unitPrice = unitPrice;
        }
    }

    private static class IdempotencyRecord {
        final InvoiceAllDTO response;
        final long expiresAtMillis;

        IdempotencyRecord(InvoiceAllDTO response, long expiresAtMillis) {
            this.response = response;
            this.expiresAtMillis = expiresAtMillis;
        }

        boolean isExpired() {
            return Instant.now().toEpochMilli() > expiresAtMillis;
        }
    }
}
