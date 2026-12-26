package com.shopethethao.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.shopethethao.auth.otp.util.EmailUtil;

import com.shopethethao.dto.CreateInvoiceRequest;
import com.shopethethao.dto.DetailedInvoicesDTO;
import com.shopethethao.dto.InvoiceAllDTO;
import com.shopethethao.dto.SizeDTO;
import com.shopethethao.dto.UpdateStatusRequest;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.accountAddress.AccountAddress;
import com.shopethethao.modules.accountAddress.AccountAddressDAO;
import com.shopethethao.modules.cancelReason.CancelReason;
import com.shopethethao.modules.cancelReason.CancelReasonDAO;
import com.shopethethao.modules.detailed_invoices.DetailedInvoices;
import com.shopethethao.modules.detailed_invoices.DetailedInvoicesDAO;
import com.shopethethao.modules.inventory.InventoryTransaction;
import com.shopethethao.modules.inventory.InventoryTransactionDAO;
import com.shopethethao.modules.invoices.Invoice;
import com.shopethethao.modules.invoices.InvoiceDAO;
import com.shopethethao.modules.invoices.InvoiceStatus;
import com.shopethethao.modules.invoices.InvoiceStatusHistory;
import com.shopethethao.modules.invoices.InvoiceStatusHistoryDAO;
import com.shopethethao.modules.payments.Payment;
import com.shopethethao.modules.payments.PaymentService;
import com.shopethethao.modules.payments.PaymentSummaryDTO;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.productSizes.ProductSizeDAO;
import com.shopethethao.modules.product_Images.ProductImages;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.vouchers.Voucher;
import com.shopethethao.modules.vouchers.VoucherAPI;
import com.shopethethao.modules.vouchers.VoucherDAO;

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

    @Autowired(required = false)
    private AccountAddressDAO accountAddressDAO;

    @Autowired
    private ProductSizeDAO productSizeDAO;

    @Autowired
    private InvoiceDAO invoiceDAO;

    @Autowired
    private DetailedInvoicesDAO detailedInvoicesDAO;

    @Autowired(required = false)
    private InventoryTransactionDAO inventoryTransactionDAO;

    @Autowired(required = false)
    private InvoiceStatusHistoryDAO statusHistoryDAO;

    @Autowired(required = false)
    private VoucherDAO voucherDAO;

    @Autowired
    private CancelReasonDAO cancelReasonDAO;

    @Autowired
    private TransactionTemplate transactionTemplate;

    @Autowired(required = false)
    private EmailUtil emailUtil;

    @Autowired(required = false)
    private PaymentService paymentService;

    public InvoiceAllDTO createOrderIdempotent(String userId, CreateInvoiceRequest request, String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.trim().isEmpty()) {
            InvoiceAllDTO created = transactionTemplate.execute(
                    status -> createOrderInternal(userId, request, UUID.randomUUID()));
            dispatchOrderConfirmationEmailAsync(userId, request, created);
            return created;
        }

        String normalizedKey = userId + "::" + idempotencyKey.trim();
        UUID idempotencyUuid = parseOrDeriveUuid(normalizedKey, idempotencyKey.trim());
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

                // Also check DB-level idempotency (UQ_Invoices_Idempotency) across server restarts
                Optional<Invoice> dbExisting = invoiceDAO.findByUser_IdAndIdempotencyKey(userId, idempotencyUuid);
                if (dbExisting.isPresent()) {
                    Invoice found = dbExisting.get();
                    List<DetailedInvoices> foundDetails = detailedInvoicesDAO.findByInvoiceId(found.getId());
                    InvoiceAllDTO dto = mapInvoiceToDetailDTO(found, foundDetails);
                    idempotencyCache.put(normalizedKey, new IdempotencyRecord(dto,
                            Instant.now().toEpochMilli() + IDEMPOTENCY_TTL_MILLIS));
                    return dto;
                }

                InvoiceAllDTO created = transactionTemplate.execute(
                        status -> createOrderInternal(userId, request, idempotencyUuid));
                if (idempotencyCache.size() >= MAX_IDEMPOTENCY_CACHE_SIZE) {
                    idempotencyCache.clear();
                }
                idempotencyCache.put(normalizedKey, new IdempotencyRecord(created,
                        Instant.now().toEpochMilli() + IDEMPOTENCY_TTL_MILLIS));
                dispatchOrderConfirmationEmailAsync(userId, request, created);
                return created;
            } finally {
                idempotencyLocks.remove(normalizedKey, lock);
            }
        }
    }

    public InvoiceAllDTO createOrderInternal(String userId, CreateInvoiceRequest request) {
        return createOrderInternal(userId, request, UUID.randomUUID());
    }

    @Transactional(rollbackFor = Exception.class)
    public InvoiceAllDTO createOrderInternal(String userId, CreateInvoiceRequest request, UUID idempotencyUuid) {
        Account customer = accountDAO.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy tài khoản người dùng."));

        if (customer.getStatus() != null && (customer.getStatus() == 0 || customer.getStatus() == 2)) {
            throw new AccessDeniedException("Tài khoản đã bị khóa và không thể đặt hàng.");
        }

        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException("Giỏ hàng không được để trống.");
        }

        // Resolve delivery snapshot (either saved Account_Addresses ID or direct checkout payload)
        String resolvedRecipientName = request.getRecipientName();
        String resolvedRecipientPhone = request.getRecipientPhone();
        String resolvedShippingAddr = request.getAddress();

        if (request.getAddressId() != null && accountAddressDAO != null) {
            AccountAddress savedAddr = accountAddressDAO
                    .findByIdAndAccount_Id(request.getAddressId(), userId)
                    .orElseThrow(() -> new IllegalArgumentException("Địa chỉ giao hàng đã chọn không hợp lệ."));
            resolvedRecipientName = savedAddr.getRecipientName();
            resolvedRecipientPhone = savedAddr.getPhone();
            resolvedShippingAddr = savedAddr.getFullAddress();
        } else {
            if (resolvedShippingAddr == null || resolvedShippingAddr.trim().isEmpty()) {
                throw new IllegalArgumentException("Địa chỉ giao hàng không được để trống.");
            }
            if (resolvedRecipientName == null || resolvedRecipientName.trim().isEmpty()) {
                resolvedRecipientName = customer.getFullname() != null && !customer.getFullname().trim().isEmpty()
                        ? customer.getFullname().trim()
                        : customer.getId();
            }
            if (resolvedRecipientPhone == null || resolvedRecipientPhone.trim().isEmpty()) {
                resolvedRecipientPhone = customer.getPhone() != null && !customer.getPhone().trim().isEmpty()
                        ? customer.getPhone().trim()
                        : "0900000000";
            }
        }

        // Limit open PENDING orders per account to prevent free COD inventory-exhaustion DoS
        if (invoiceDAO.countByUser_IdAndStatus(userId, InvoiceStatus.PENDING) >= 10) {
            throw new IllegalStateException("Bạn đang có quá nhiều đơn hàng chờ xác nhận. Vui lòng hoàn tất hoặc hủy bớt trước khi đặt thêm.");
        }

        // Consolidate duplicate lines with overflow-safe arithmetic and sort deterministically
        Map<String, CreateInvoiceRequest.OrderItemRequest> mergedItems = new LinkedHashMap<>();
        for (CreateInvoiceRequest.OrderItemRequest item : request.getItems()) {
            if ((item.getVariantId() == null && item.getProductId() == null)
                    || item.getQuantity() <= 0
                    || item.getQuantity() > 100) {
                throw new IllegalArgumentException("Thông tin sản phẩm hoặc số lượng không hợp lệ (1–100).");
            }
            String key = item.getVariantId() != null
                    ? "var_" + item.getVariantId()
                    : item.getProductId() + ":"
                            + (item.getSizeId() != null ? "id_" + item.getSizeId()
                                    : "name_" + (item.getSizeName() != null ? item.getSizeName().trim().toLowerCase() : ""))
                            + ":" + (item.getColorId() != null ? item.getColorId() : "");
            mergedItems.merge(key, copyItem(item), (existing, incoming) -> {
                int sum;
                try {
                    sum = Math.addExact(existing.getQuantity(), incoming.getQuantity());
                } catch (ArithmeticException ex) {
                    throw new IllegalArgumentException("Số lượng sản phẩm vượt quá giới hạn cho phép.");
                }
                if (sum > 100) {
                    throw new IllegalArgumentException("Tổng số lượng cho mỗi sản phẩm tối đa là 100 trên một đơn hàng.");
                }
                existing.setQuantity(sum);
                return existing;
            });
        }

        List<CreateInvoiceRequest.OrderItemRequest> sortedItems = new ArrayList<>(mergedItems.values());
        sortedItems.sort(Comparator
                .comparing((CreateInvoiceRequest.OrderItemRequest i) -> i.getVariantId() != null ? i.getVariantId() : Integer.MAX_VALUE)
                .thenComparing(i -> i.getProductId() != null ? i.getProductId() : Integer.MAX_VALUE)
                .thenComparing(i -> i.getSizeId() != null ? i.getSizeId() : Integer.MAX_VALUE));

        BigDecimal subtotal = BigDecimal.ZERO;
        List<PreparedLine> preparedLines = new ArrayList<>();

        for (CreateInvoiceRequest.OrderItemRequest item : sortedItems) {
            ProductSize lockedVariant = resolveAndLockVariant(item);
            Product product = lockedVariant.getProduct();

            if (product != null && (!Boolean.TRUE.equals(product.getStatus()) || product.getDeletedAt() != null)) {
                throw new IllegalStateException("Sản phẩm '" + product.getName() + "' hiện đã ngừng kinh doanh.");
            }
            if (Boolean.FALSE.equals(lockedVariant.getIsActive()) || lockedVariant.getDeletedAt() != null) {
                throw new IllegalStateException("Phiên bản sản phẩm đã chọn hiện ngừng kinh doanh.");
            }
            if (lockedVariant.getQuantity() < item.getQuantity()) {
                throw new IllegalStateException(String.format(
                        "Sản phẩm '%s' (Size %s) không đủ tồn kho (còn %d, yêu cầu %d).",
                        product != null ? product.getName() : lockedVariant.getSku(),
                        lockedVariant.getSize() != null ? lockedVariant.getSize().getName() : "N/A",
                        lockedVariant.getQuantity(),
                        item.getQuantity()));
            }

            BigDecimal unitPrice = resolveAuthoritativePrice(product, lockedVariant);
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
            subtotal = subtotal.add(lineTotal);

            // Deduct variant stock atomically inside transaction
            lockedVariant.setQuantity(lockedVariant.getQuantity() - item.getQuantity());
            productSizeDAO.save(lockedVariant);

            preparedLines.add(new PreparedLine(lockedVariant, item.getQuantity(), unitPrice));
        }

        // Server-authoritative voucher & shipping calculation
        AppliedVoucherResult voucherRes = applyAndLockVoucher(userId, request.getCouponCode(), subtotal);
        BigDecimal discount = voucherRes.discount;
        BigDecimal shippingFee = subtotal.compareTo(FREE_SHIPPING_THRESHOLD) >= 0
                ? BigDecimal.ZERO
                : STANDARD_SHIPPING_FEE;
        BigDecimal totalAmount = subtotal.subtract(discount).add(shippingFee).max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);

        String finalNote = buildNoteWithCoupon(request.getNote(), request.getCouponCode(), discount);
        String canonicalPaymentMethod = normalizePaymentMethod(request.getPaymentMethod());

        if (paymentService != null) {
            paymentService.validateOnlineMethodAvailability(canonicalPaymentMethod);
        }

        Invoice invoice = new Invoice();
        invoice.setUser(customer);
        invoice.setIdempotencyKey(idempotencyUuid != null ? idempotencyUuid : UUID.randomUUID());
        invoice.setOrderDate(LocalDateTime.now());
        invoice.setUpdatedAt(LocalDateTime.now());
        invoice.setRecipientName(truncate(resolvedRecipientName, 100));
        invoice.setRecipientPhone(truncate(resolvedRecipientPhone.replaceAll("[^0-9+]", ""), 15));
        invoice.setShippingAddress(truncate(resolvedShippingAddr.trim(), 500));
        invoice.setNote(truncate(finalNote, 200));
        invoice.setVoucher(voucherRes.voucher);
        invoice.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        invoice.setDiscountAmount(discount.setScale(2, RoundingMode.HALF_UP));
        invoice.setShippingFee(shippingFee.setScale(2, RoundingMode.HALF_UP));
        invoice.setTotalAmount(totalAmount);
        invoice.setPaymentMethod(canonicalPaymentMethod);
        // VULN-C06 FIX: Never mark online payment methods as PAID without verified payment gateway callback
        invoice.setPaymentStatus("COD".equals(canonicalPaymentMethod) ? "UNPAID" : "PENDING");
        invoice.setPaidAt(null);
        invoice.setStatus(InvoiceStatus.PENDING);

        Invoice savedInvoice = invoiceDAO.save(invoice);

        List<DetailedInvoices> savedDetails = new ArrayList<>();
        for (PreparedLine line : preparedLines) {
            Product prod = line.variant.getProduct();
            DetailedInvoices detail = new DetailedInvoices();
            detail.setInvoice(savedInvoice);
            detail.setVariant(line.variant);
            detail.setProductName(prod != null && prod.getName() != null ? prod.getName() : "Sản phẩm");
            detail.setSku(line.variant.getSku() != null ? line.variant.getSku() : "SS-SKU");
            detail.setSizeName(line.variant.getSize() != null && line.variant.getSize().getName() != null
                    ? line.variant.getSize().getName() : "Tiêu chuẩn");
            detail.setColorName(line.variant.getColor() != null ? line.variant.getColor().getName() : null);
            detail.setQuantity(line.quantity);
            detail.setUnitPrice(line.unitPrice.setScale(2, RoundingMode.HALF_UP));
            detail.setLineTotal(line.unitPrice.multiply(BigDecimal.valueOf(line.quantity)).setScale(2, RoundingMode.HALF_UP));
            savedDetails.add(detailedInvoicesDAO.save(detail));

            if (inventoryTransactionDAO != null) {
                InventoryTransaction tx = new InventoryTransaction();
                tx.setVariant(line.variant);
                tx.setChangeQty(-line.quantity);
                tx.setReason("SALE");
                tx.setInvoice(savedInvoice);
                tx.setCreatedAt(LocalDateTime.now());
                inventoryTransactionDAO.save(tx);
            }
        }

        if (statusHistoryDAO != null) {
            InvoiceStatusHistory hist = new InvoiceStatusHistory();
            hist.setInvoiceId(savedInvoice.getId());
            hist.setStatus(InvoiceStatus.PENDING.name());
            hist.setChangedBy(userId);
            hist.setChangedAt(LocalDateTime.now());
            statusHistoryDAO.save(hist);
        }

        Payment initialPayment = null;
        if (paymentService != null) {
            initialPayment = paymentService.createInitialPayment(savedInvoice, canonicalPaymentMethod, userId);
        }

        InvoiceAllDTO dto = mapInvoiceToDetailDTO(savedInvoice, savedDetails);
        if (initialPayment != null && paymentService != null) {
            dto.setPayment(paymentService.toSummaryDTO(initialPayment, savedInvoice));
        }
        return dto;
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

        // VULN-H09 FIX: Lock Invoice row with PESSIMISTIC_WRITE to prevent concurrent double-cancel/return stock inflation
        Invoice invoice = invoiceDAO.findByIdForUpdate(invoiceId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy hóa đơn với ID: " + invoiceId));

        InvoiceStatus currentStatus = invoice.getStatus();
        InvoiceStatus targetStatus = request.getStatus();

        if (!isStaffOrAdmin) {
            boolean isOwner = invoice.getUser() != null
                    && invoice.getUser().getId().equals(currentUserId);
            if (!isOwner) {
                throw new AccessDeniedException("Bạn không có quyền thao tác trên đơn hàng này.");
            }
            if ((currentStatus != InvoiceStatus.PENDING && currentStatus != InvoiceStatus.CONFIRMED)
                    || targetStatus != InvoiceStatus.CANCELLED) {
                throw new AccessDeniedException("Khách hàng chỉ có thể hủy đơn hàng khi chưa giao vận.");
            }
            if (!"COD".equalsIgnoreCase(invoice.getPrimaryPaymentMethod())
                    && "PAID".equalsIgnoreCase(invoice.getPrimaryPaymentStatus())) {
                throw new IllegalStateException(
                        "Đơn hàng đã thanh toán trực tuyến. Vui lòng liên hệ CSKH 1900 6868 để được hỗ trợ hủy và hoàn tiền.");
            }
        }

        if (!isValidStatusTransition(currentStatus, targetStatus)) {
            throw new IllegalArgumentException(
                    "Không thể chuyển từ trạng thái " + currentStatus + " sang " + targetStatus);
        }

        boolean newlyCancelled = targetStatus == InvoiceStatus.CANCELLED
                && currentStatus != InvoiceStatus.CANCELLED;
        String cancelReasonText = null;
        String cancelNoteText = (request.getNote() != null && !request.getNote().trim().isEmpty())
                ? request.getNote().trim()
                : null;

        if (targetStatus == InvoiceStatus.CANCELLED) {
            if (request.getCancelReasonId() == null) {
                throw new IllegalArgumentException("Vui lòng cung cấp lý do hủy đơn hàng.");
            }
            CancelReason cancelReason = cancelReasonDAO.findById(request.getCancelReasonId())
                    .orElseThrow(() -> new NoSuchElementException(
                            "Không tìm thấy lý do hủy với ID: " + request.getCancelReasonId()));
            invoice.setCancelReason(cancelReason);
            cancelReasonText = cancelReason.getReason();
            restoreStockAndVoucherForReversedInvoice(invoice, "CANCEL");
            updatePaymentStatusOnOrderEvent(invoice, "FAILED");
            if (paymentService != null) {
                paymentService.cancelOpenPaymentsForInvoice(
                        invoice.getId(),
                        "Đơn hàng đã hủy: " + cancelReasonText,
                        currentUserId);
            }
        } else if (targetStatus == InvoiceStatus.RETURNED) {
            restoreStockAndVoucherForReversedInvoice(invoice, "RETURN");
            updatePaymentStatusOnOrderEvent(invoice, "REFUNDED");
        } else if (targetStatus == InvoiceStatus.DELIVERED) {
            invoice.setCancelReason(null);
            updatePaymentStatusOnOrderEvent(invoice, "PAID");
        } else {
            invoice.setCancelReason(null);
        }

        if (request.getNote() != null && !request.getNote().trim().isEmpty()) {
            invoice.setNote(truncate(request.getNote().trim(), 200));
        }

        invoice.setStatus(targetStatus);
        invoice.setUpdatedAt(LocalDateTime.now());
        invoiceDAO.save(invoice);

        if (statusHistoryDAO != null) {
            InvoiceStatusHistory hist = new InvoiceStatusHistory();
            hist.setInvoiceId(invoice.getId());
            hist.setStatus(targetStatus.name());
            hist.setChangedBy(currentUserId);
            hist.setChangedAt(LocalDateTime.now());
            statusHistoryDAO.save(hist);
        }

        if (newlyCancelled) {
            String targetEmail = invoice.getUser() != null && invoice.getUser().getEmail() != null
                    ? invoice.getUser().getEmail().trim()
                    : null;
            List<DetailedInvoices> detailRows = detailedInvoicesDAO.findByInvoiceId(invoice.getId());
            InvoiceAllDTO orderSnapshot = mapInvoiceToDetailDTO(invoice, detailRows);
            final String finalReason = cancelReasonText;
            final String finalNote = cancelNoteText;
            final boolean byAdmin = isStaffOrAdmin;
            Runnable sendTask = () -> dispatchOrderCancelledEmailAsync(
                    targetEmail, orderSnapshot, finalReason, finalNote, byAdmin);
            if (TransactionSynchronizationManager.isActualTransactionActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        sendTask.run();
                    }
                });
            } else {
                sendTask.run();
            }
        }
    }

    public InvoiceAllDTO mapInvoiceToDetailDTO(Invoice invoice, List<DetailedInvoices> details) {
        InvoiceAllDTO dto = new InvoiceAllDTO();
        dto.setId(invoice.getId());
        dto.setOrderDate(invoice.getOrderDate());
        dto.setAddress(invoice.getAddress());
        dto.setRecipientName(invoice.getRecipientName());
        dto.setRecipientPhone(invoice.getRecipientPhone());
        dto.setStatus(invoice.getStatus().toString());
        dto.setNote(invoice.getNote());
        dto.setSubtotal(invoice.getSubtotal());
        dto.setDiscountAmount(invoice.getDiscountAmount());
        dto.setShippingFee(invoice.getShippingFee());
        dto.setTotalAmount(invoice.getTotalAmount());
        dto.setPaymentMethod(invoice.getPrimaryPaymentMethod());
        dto.setPaymentStatus(invoice.getPrimaryPaymentStatus());
        dto.setPaidAt(invoice.getPaidAt());
        if (paymentService != null && invoice.getId() != null) {
            PaymentSummaryDTO latestPay = paymentService.getLatestSummaryOptional(invoice.getId());
            if (latestPay != null) {
                dto.setPayment(latestPay);
            }
        }
        if (invoice.getVoucher() != null) {
            dto.setVoucherCode(invoice.getVoucher().getCode());
        }
        if (invoice.getUser() != null) {
            dto.setUserId(invoice.getUser().getId());
            dto.setFullnames(invoice.getRecipientName() != null && !invoice.getRecipientName().isEmpty()
                    ? invoice.getRecipientName()
                    : invoice.getUser().getFullname());
        }
        dto.setCancelReason(invoice.getCancelReason() != null ? invoice.getCancelReason().getReason() : null);

        String invoicePayMethod = invoice.getPrimaryPaymentMethod();

        List<DetailedInvoicesDTO> detailDTOs = details.stream().map(detailedInvoice -> {
            DetailedInvoicesDTO d = new DetailedInvoicesDTO();
            d.setId(detailedInvoice.getId());
            d.setInvoiceId(invoice.getId());
            d.setProductName(detailedInvoice.getProductName());
            d.setSku(detailedInvoice.getSku());
            d.setColorName(detailedInvoice.getColorName());
            d.setSelectedSize(detailedInvoice.getSizeName());

            ProductSize var = detailedInvoice.getVariant();
            if (var != null) {
                d.setVariantId(var.getId());
                Product prod = var.getProduct();
                if (prod != null) {
                    d.setProductId(prod.getId());
                    if (d.getProductName() == null) d.setProductName(prod.getName());
                    if (prod.getImages() != null) {
                        Integer boughtColorId = var.getColor() != null ? var.getColor().getId() : null;
                        d.setProductImages(prod.getImages().stream()
                                .filter(img -> img.getImageUrl() != null && !img.getImageUrl().isBlank())
                                .sorted((a, b) -> {
                                    boolean aMatch = boughtColorId != null && a.getColor() != null
                                            && boughtColorId.equals(a.getColor().getId());
                                    boolean bMatch = boughtColorId != null && b.getColor() != null
                                            && boughtColorId.equals(b.getColor().getId());
                                    return Boolean.compare(bMatch, aMatch);
                                })
                                .map(ProductImages::getImageUrl)
                                .collect(Collectors.toList()));
                    }
                    if (prod.getSizes() != null) {
                        d.setProductSizes(prod.getSizes().stream()
                                .map(ps -> {
                                    SizeDTO s = new SizeDTO();
                                    s.setId(ps.getSize() != null ? ps.getSize().getId() : null);
                                    s.setVariantId(ps.getId());
                                    s.setSku(ps.getSku());
                                    s.setName(ps.getSize() != null ? ps.getSize().getName() : null);
                                    s.setColorName(ps.getColor() != null ? ps.getColor().getName() : null);
                                    s.setQuantity(ps.getQuantity());
                                    s.setPrice(ps.getPrice());
                                    s.setCompareAtPrice(ps.getCompareAtPrice());
                                    return s;
                                })
                                .collect(Collectors.toList()));
                    }
                }
            }
            d.setQuantity(detailedInvoice.getQuantity());
            d.setUnitPrice(detailedInvoice.getUnitPrice());
            d.setLineTotal(detailedInvoice.getLineTotal());
            d.setPaymentMethod(invoicePayMethod);
            return d;
        }).collect(Collectors.toList());

        dto.setDetailedInvoices(detailDTOs);
        return dto;
    }

    public BigDecimal calculateServerVoucherDiscount(String couponCode, BigDecimal subtotal) {
        if (couponCode == null || couponCode.trim().isEmpty()) {
            return BigDecimal.ZERO;
        }
        String normalized = couponCode.trim().toUpperCase(Locale.ROOT);

        if (voucherDAO != null) {
            Optional<Voucher> dbVoucherOpt = voucherDAO.findByCodeIgnoreCase(normalized);
            if (dbVoucherOpt.isPresent()) {
                Voucher v = dbVoucherOpt.get();
                String eligibilityError = VoucherAPI.validateVoucherEligibility(v, subtotal, VoucherAPI.nowVn());
                if (eligibilityError != null) {
                    throw new IllegalArgumentException(eligibilityError);
                }
                return VoucherAPI.computeDiscount(v, subtotal);
            }
        }
        throw new IllegalArgumentException("Mã giảm giá '" + normalized + "' không tồn tại hoặc đã hết hạn.");
    }

    private AppliedVoucherResult applyAndLockVoucher(String userId, String couponCode, BigDecimal subtotal) {
        if (couponCode == null || couponCode.trim().isEmpty()) {
            return new AppliedVoucherResult(null, BigDecimal.ZERO);
        }
        if (couponCode.contains(",") || couponCode.contains(";")) {
            throw new IllegalArgumentException("Mỗi đơn hàng chỉ được áp dụng 1 mã giảm giá.");
        }
        String normalized = couponCode.trim().toUpperCase(Locale.ROOT);
        if (voucherDAO != null) {
            Optional<Voucher> lockedOpt = voucherDAO.findByCodeForUpdate(normalized);
            if (lockedOpt.isEmpty()) {
                throw new IllegalArgumentException("Mã giảm giá '" + normalized + "' không tồn tại hoặc đã bị gỡ bỏ.");
            }
            Voucher v = lockedOpt.get();
            String eligibilityError = VoucherAPI.validateVoucherEligibility(v, subtotal, VoucherAPI.nowVn());
            if (eligibilityError != null) {
                throw new IllegalArgumentException(eligibilityError);
            }
            if (invoiceDAO != null
                    && userId != null
                    && v.getId() != null
                    && invoiceDAO.existsByUser_IdAndVoucher_IdAndStatusNotIn(
                            userId, v.getId(), VoucherAPI.REVERSED_INVOICE_STATUSES)) {
                throw new IllegalArgumentException(
                        "Bạn đã sử dụng mã giảm giá '" + v.getCode()
                                + "' trước đó. Mỗi tài khoản chỉ được dùng mỗi mã 1 lần.");
            }
            BigDecimal disc = VoucherAPI.computeDiscount(v, subtotal);
            v.setUsedCount((v.getUsedCount() != null ? v.getUsedCount() : 0) + 1);
            voucherDAO.save(v);
            return new AppliedVoucherResult(v, disc);
        }
        return new AppliedVoucherResult(null, calculateServerVoucherDiscount(normalized, subtotal));
    }

    private void restoreStockAndVoucherForReversedInvoice(Invoice invoice, String txReason) {
        restoreInventoryAndVoucher(
                invoice, txReason, detailedInvoicesDAO, productSizeDAO, inventoryTransactionDAO, voucherDAO);
    }

    /**
     * Restores variant stock (locked in variantId ASC order to avoid deadlocks) and decrements voucher usage.
     * Caller must hold the parent Invoice lock inside an active transaction.
     */
    public static void restoreInventoryAndVoucher(
            Invoice invoice,
            String txReason,
            DetailedInvoicesDAO detailedInvoicesDAO,
            ProductSizeDAO productSizeDAO,
            InventoryTransactionDAO inventoryTransactionDAO,
            VoucherDAO voucherDAO) {
        List<DetailedInvoices> details = new ArrayList<>(detailedInvoicesDAO.findByInvoiceId(invoice.getId()));
        details.sort(Comparator.comparing(d -> d.getVariant() != null && d.getVariant().getId() != null
                ? d.getVariant().getId()
                : Integer.MAX_VALUE));
        for (DetailedInvoices detail : details) {
            ProductSize variant = detail.getVariant();
            if (variant == null) continue;
            ProductSize locked = productSizeDAO.findByIdForUpdate(variant.getId()).orElse(variant);
            locked.setQuantity(Math.addExact(locked.getQuantity(), detail.getQuantity()));
            productSizeDAO.save(locked);

            if (inventoryTransactionDAO != null) {
                InventoryTransaction tx = new InventoryTransaction();
                tx.setVariant(locked);
                tx.setChangeQty(detail.getQuantity());
                tx.setReason(txReason);
                tx.setInvoice(invoice);
                tx.setCreatedAt(LocalDateTime.now());
                inventoryTransactionDAO.save(tx);
            }
        }

        if (invoice.getVoucher() != null && voucherDAO != null) {
            voucherDAO.findByCodeForUpdate(invoice.getVoucher().getCode()).ifPresent(v -> {
                if (v.getUsedCount() != null && v.getUsedCount() > 0) {
                    v.setUsedCount(v.getUsedCount() - 1);
                    voucherDAO.save(v);
                }
            });
        }
    }

    private void updatePaymentStatusOnOrderEvent(Invoice invoice, String targetPayStatus) {
        if (invoice == null) return;
        String current = invoice.getPrimaryPaymentStatus();
        boolean isCod = "COD".equalsIgnoreCase(invoice.getPrimaryPaymentMethod());
        if ("FAILED".equals(targetPayStatus)) {
            if ("PENDING".equalsIgnoreCase(current) || "UNPAID".equalsIgnoreCase(current)) {
                invoice.setPaymentStatus("FAILED");
            }
        } else if ("PAID".equals(targetPayStatus)) {
            // Only COD orders transition UNPAID -> PAID upon delivery.
            // Online orders MUST be verified strictly via payment gateway webhook / reconciliation API.
            if (isCod && ("PENDING".equalsIgnoreCase(current) || "UNPAID".equalsIgnoreCase(current))) {
                invoice.setPaymentStatus("PAID");
                invoice.setPaidAt(LocalDateTime.now());
            }
        } else if ("REFUNDED".equals(targetPayStatus)) {
            if ("PAID".equalsIgnoreCase(current)) {
                invoice.setPaymentStatus("REFUNDED");
            }
        }
    }

    private ProductSize resolveAndLockVariant(CreateInvoiceRequest.OrderItemRequest item) {
        if (item.getVariantId() != null) {
            Optional<ProductSize> byVarId = productSizeDAO.findByIdForUpdate(item.getVariantId());
            if (byVarId.isPresent()) {
                return byVarId.get();
            }
        }
        if (item.getProductId() != null && item.getSizeId() != null) {
            Optional<ProductSize> bySizeId = productSizeDAO.findByProductIdAndSizeIdForUpdate(
                    item.getProductId(), item.getSizeId());
            if (bySizeId.isPresent()) {
                return bySizeId.get();
            }
        }
        if (item.getProductId() != null && item.getSizeName() != null && !item.getSizeName().trim().isEmpty()) {
            Optional<ProductSize> bySizeName = productSizeDAO.findByProductIdAndSizeNameForUpdate(
                    item.getProductId(), item.getSizeName().trim());
            if (bySizeName.isPresent()) {
                return bySizeName.get();
            }
        }
        if (item.getProductId() != null) {
            List<ProductSize> all = productSizeDAO.findByProductId(item.getProductId());
            Optional<ProductSize> fallback = all.stream()
                    .filter(v -> !Boolean.FALSE.equals(v.getIsActive()))
                    .sorted(Comparator
                            .comparing((ProductSize v) -> v.getQuantity() > 0 ? 0 : 1)
                            .thenComparing(ProductSize::getPrice))
                    .findFirst();
            if (fallback.isPresent()) {
                return productSizeDAO.findByIdForUpdate(fallback.get().getId()).orElse(fallback.get());
            }
        }
        throw new NoSuchElementException("Không tìm thấy biến thể kích cỡ hợp lệ cho sản phẩm đã chọn.");
    }

    private BigDecimal resolveAuthoritativePrice(Product product, ProductSize productSize) {
        if (productSize != null && productSize.getPrice() != null
                && productSize.getPrice().compareTo(BigDecimal.ZERO) > 0) {
            return productSize.getPrice();
        }
        if (product != null && product.getPrice() != null && product.getPrice().compareTo(BigDecimal.ZERO) > 0) {
            return product.getPrice();
        }
        throw new IllegalStateException("Sản phẩm chưa có giá bán hợp lệ.");
    }

    private boolean isValidStatusTransition(InvoiceStatus currentStatus, InvoiceStatus newStatus) {
        if (currentStatus == null || newStatus == null || currentStatus == newStatus) {
            return false;
        }
        return switch (currentStatus) {
            case PENDING -> newStatus == InvoiceStatus.CONFIRMED
                    || newStatus == InvoiceStatus.SHIPPING
                    || newStatus == InvoiceStatus.CANCELLED;
            case CONFIRMED -> newStatus == InvoiceStatus.SHIPPING
                    || newStatus == InvoiceStatus.CANCELLED;
            case SHIPPING -> newStatus == InvoiceStatus.DELIVERED
                    || newStatus == InvoiceStatus.CANCELLED;
            case DELIVERED -> newStatus == InvoiceStatus.RETURNED;
            case CANCELLED, RETURNED -> false;
        };
    }

    public static String normalizePaymentMethod(String raw) {
        if (raw == null || raw.trim().isEmpty()) return "COD";
        String u = raw.trim().toUpperCase(Locale.ROOT);
        if (u.contains("CARD") || u.contains("VISA") || u.contains("THẺ") || u.contains("THE")) {
            return "CARD";
        }
        if (u.contains("PAYOS")) return "PAYOS";
        if (u.contains("VNPAY")) return "VNPAY";
        if (u.contains("ZALO")) return "ZALOPAY";
        if (u.contains("SEPAY") || u.contains("VIETQR") || u.contains("QR")
                || u.contains("BANK") || u.contains("CHUYỂN KHOẢN") || u.contains("CHUYEN KHOAN")) {
            return "BANK_TRANSFER";
        }
        return "COD";
    }

    private UUID parseOrDeriveUuid(String namespacedKey, String rawKey) {
        try {
            return UUID.fromString(rawKey);
        } catch (IllegalArgumentException ex) {
            return UUID.nameUUIDFromBytes(namespacedKey.getBytes(StandardCharsets.UTF_8));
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
        copy.setVariantId(src.getVariantId());
        copy.setProductId(src.getProductId());
        copy.setSizeId(src.getSizeId());
        copy.setSizeName(src.getSizeName());
        copy.setColorId(src.getColorId());
        copy.setQuantity(src.getQuantity());
        return copy;
    }

    private void evictExpiredIdempotencyRecords() {
        long now = Instant.now().toEpochMilli();
        idempotencyCache.entrySet().removeIf(entry -> entry.getValue().expiresAtMillis <= now);
    }

    private void dispatchOrderConfirmationEmailAsync(
            String userId,
            CreateInvoiceRequest request,
            InvoiceAllDTO order) {
        if (emailUtil == null || order == null) {
            return;
        }
        // VULN-M06 FIX: Send order confirmation strictly to the authenticated account's verified email
        String targetEmail = userId != null
                ? accountDAO.findById(userId)
                        .map(Account::getEmail)
                        .filter(e -> e != null && !e.trim().isEmpty())
                        .map(String::trim)
                        .orElse(null)
                : null;

        if (targetEmail == null || !targetEmail.contains("@")) {
            return;
        }

        final String finalEmail = targetEmail;
        CompletableFuture.runAsync(() -> {
            try {
                emailUtil.sendOrderConfirmationEmail(finalEmail, order);
                logger.info("Sent order confirmation email for invoice #{} to {}", order.getId(), finalEmail);
            } catch (Exception e) {
                logger.error("Failed to send order confirmation email for invoice #{} to {}: {}",
                        order.getId(), finalEmail, e.getMessage());
            }
        });
    }

    private void dispatchOrderCancelledEmailAsync(
            String targetEmail,
            InvoiceAllDTO order,
            String cancelReason,
            String note,
            boolean cancelledByAdmin) {
        if (emailUtil == null || order == null) {
            return;
        }
        if (targetEmail == null || !targetEmail.contains("@")) {
            logger.warn("Skipped cancel email for invoice #{} — customer email missing or invalid.",
                    order.getId());
            return;
        }
        CompletableFuture.runAsync(() -> {
            try {
                emailUtil.sendOrderCancelledEmail(targetEmail, order, cancelReason, note, cancelledByAdmin);
                logger.info("Sent order cancellation apology email for invoice #{} to {} (reason={})",
                        order.getId(), targetEmail, cancelReason);
            } catch (Exception e) {
                logger.error("Failed to send order cancellation email for invoice #{} to {}: {}",
                        order.getId(), targetEmail, e.getMessage());
            }
        });
    }

    private record AppliedVoucherResult(Voucher voucher, BigDecimal discount) {}

    private record PreparedLine(ProductSize variant, int quantity, BigDecimal unitPrice) {}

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
