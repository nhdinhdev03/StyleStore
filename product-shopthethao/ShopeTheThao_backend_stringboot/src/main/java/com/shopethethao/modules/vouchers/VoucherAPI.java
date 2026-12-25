package com.shopethethao.modules.vouchers;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.auth.security.AuthRateLimitService;
import com.shopethethao.auth.security.user.entity.UserDetailsImpl;
import com.shopethethao.modules.invoices.InvoiceDAO;
import com.shopethethao.modules.invoices.InvoiceStatus;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/vouchers")
public class VoucherAPI {

    public static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    public static final List<InvoiceStatus> REVERSED_INVOICE_STATUSES =
            List.of(InvoiceStatus.CANCELLED, InvoiceStatus.RETURNED);
    private static final DateTimeFormatter VN_DATETIME_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final Pattern CODE_PATTERN = Pattern.compile("^[A-Z0-9_-]{3,30}$");

    @Autowired
    private VoucherDAO voucherDAO;

    @Autowired(required = false)
    private InvoiceDAO invoiceDAO;

    @Autowired(required = false)
    private AuthRateLimitService authRateLimitService;

    @Autowired(required = false)
    private UserHistoryService userHistoryService;

    @Autowired(required = false)
    private HttpServletRequest httpRequest;

    private static final String AUDIT_PAGE = "Mã giảm giá (Voucher)";

    public static LocalDateTime nowVn() {
        return LocalDateTime.now(VN_ZONE);
    }

    @GetMapping("/active")
    public ResponseEntity<List<Voucher>> getActiveVouchers() {
        return ResponseEntity.ok(voucherDAO.findActiveVouchers(nowVn()));
    }

    public ResponseEntity<?> validateVoucher(String code, BigDecimal subtotal) {
        return validateVoucher(code, subtotal, null);
    }

    @GetMapping("/validate")
    public ResponseEntity<?> validateVoucher(
            @RequestParam("code") String code,
            @RequestParam(value = "subtotal", defaultValue = "0") BigDecimal subtotal,
            HttpServletRequest request) {
        if (authRateLimitService != null) {
            String clientIp = request != null ? request.getRemoteAddr() : "unknown";
            if (!authRateLimitService.allowRequest("voucher-validate", clientIp, 20, 60_000L)) {
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                        .body(new MessageResponse("Bạn đã kiểm tra mã giảm giá quá nhiều lần. Vui lòng thử lại sau 1 phút."));
            }
        }
        if (code == null || code.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập mã giảm giá."));
        }
        if (code.contains(",") || code.contains(";")) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Mỗi đơn hàng chỉ được áp dụng 1 mã giảm giá."));
        }
        String normalizedCode = code.trim().toUpperCase(Locale.ROOT);
        Voucher voucher = voucherDAO.findByCodeIgnoreCase(normalizedCode).orElse(null);
        if (voucher == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse("Mã giảm giá '" + normalizedCode + "' không tồn tại."));
        }

        BigDecimal safeSubtotal = subtotal != null && subtotal.compareTo(BigDecimal.ZERO) > 0
                ? subtotal
                : BigDecimal.ZERO;
        String eligibilityError = validateVoucherEligibility(voucher, safeSubtotal, nowVn());
        if (eligibilityError != null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse(eligibilityError));
        }

        String currentUserId = resolveAuthenticatedUserId();
        if (currentUserId != null
                && invoiceDAO != null
                && voucher.getId() != null
                && invoiceDAO.existsByUser_IdAndVoucher_IdAndStatusNotIn(
                        currentUserId, voucher.getId(), REVERSED_INVOICE_STATUSES)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse(
                            "Bạn đã sử dụng mã giảm giá '" + voucher.getCode()
                                    + "' trước đó. Mỗi tài khoản chỉ được dùng mỗi mã 1 lần."));
        }

        BigDecimal discount = computeDiscount(voucher, safeSubtotal);
        BigDecimal finalSubtotal = safeSubtotal.subtract(discount).max(BigDecimal.ZERO);

        Map<String, Object> result = new HashMap<>();
        result.put("id", voucher.getId());
        result.put("code", voucher.getCode());
        result.put("discountType", voucher.getDiscountType());
        result.put("discountValue", voucher.getDiscountValue());
        result.put("maxDiscount", voucher.getMaxDiscount());
        result.put("minOrderAmount", voucher.getMinOrderAmount());
        result.put("startsAt", voucher.getStartsAt());
        result.put("endsAt", voucher.getEndsAt());
        result.put("discountAmount", discount);
        result.put("finalSubtotal", finalSubtotal);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/get/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Voucher>> findAll() {
        return ResponseEntity.ok(voucherDAO.findAll(Sort.by(Sort.Order.desc("id"))));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> create(@RequestBody Voucher voucher) {
        String validationError = normalizeAndValidatePayload(voucher, null);
        if (validationError != null) {
            return ResponseEntity.badRequest().body(new MessageResponse(validationError));
        }
        if (voucherDAO.findByCodeIgnoreCase(voucher.getCode()).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new MessageResponse("Mã giảm giá '" + voucher.getCode() + "' đã tồn tại!"));
        }
        voucher.setId(null);
        voucher.setUsedCount(0);
        Voucher saved = voucherDAO.save(voucher);
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.CREATE_VOUCHER,
                "Tạo mã giảm giá mới " + saved.getCode(),
                AUDIT_PAGE,
                "Thêm mới",
                "#" + saved.getId() + " — " + saved.getCode(),
                List.of(
                        AuditLogBuilder.kv("Loại giảm", saved.getDiscountType()),
                        AuditLogBuilder.kv("Mức giảm", "PERCENT".equals(saved.getDiscountType())
                                ? saved.getDiscountValue() + "%"
                                : AuditLogBuilder.formatMoney(saved.getDiscountValue())),
                        AuditLogBuilder.kv("Đơn tối thiểu", AuditLogBuilder.formatMoney(saved.getMinOrderAmount())),
                        AuditLogBuilder.kv("Giới hạn lượt", saved.getUsageLimit() != null ? saved.getUsageLimit() : "Không giới hạn")),
                null);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> update(@PathVariable Integer id, @RequestBody Voucher incoming) {
        Voucher existing = voucherDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        String validationError = normalizeAndValidatePayload(incoming, existing);
        if (validationError != null) {
            return ResponseEntity.badRequest().body(new MessageResponse(validationError));
        }
        Voucher duplicate = voucherDAO.findByCodeIgnoreCase(incoming.getCode()).orElse(null);
        if (duplicate != null && !duplicate.getId().equals(id)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new MessageResponse("Mã giảm giá '" + incoming.getCode() + "' đã tồn tại!"));
        }

        List<String> diffs = new java.util.ArrayList<>();
        if (AuditLogBuilder.differs(existing.getCode(), incoming.getCode())) diffs.add(AuditLogBuilder.diff("Mã voucher", existing.getCode(), incoming.getCode()));
        if (AuditLogBuilder.differs(existing.getDiscountType(), incoming.getDiscountType())) diffs.add(AuditLogBuilder.diff("Loại giảm", existing.getDiscountType(), incoming.getDiscountType()));
        if (AuditLogBuilder.differs(existing.getDiscountValue(), incoming.getDiscountValue())) diffs.add(AuditLogBuilder.diff("Giá trị giảm", existing.getDiscountValue(), incoming.getDiscountValue()));
        if (AuditLogBuilder.differs(existing.getMaxDiscount(), incoming.getMaxDiscount())) diffs.add(AuditLogBuilder.diff("Giảm tối đa", existing.getMaxDiscount(), incoming.getMaxDiscount()));
        if (AuditLogBuilder.differs(existing.getMinOrderAmount(), incoming.getMinOrderAmount())) diffs.add(AuditLogBuilder.diff("Đơn tối thiểu", AuditLogBuilder.formatMoney(existing.getMinOrderAmount()), AuditLogBuilder.formatMoney(incoming.getMinOrderAmount())));
        if (AuditLogBuilder.differs(existing.getUsageLimit(), incoming.getUsageLimit())) diffs.add(AuditLogBuilder.diff("Giới hạn lượt", existing.getUsageLimit(), incoming.getUsageLimit()));
        if (AuditLogBuilder.differs(existing.getStartsAt(), incoming.getStartsAt())) diffs.add(AuditLogBuilder.diff("Bắt đầu", existing.getStartsAt(), incoming.getStartsAt()));
        if (AuditLogBuilder.differs(existing.getEndsAt(), incoming.getEndsAt())) diffs.add(AuditLogBuilder.diff("Kết thúc", existing.getEndsAt(), incoming.getEndsAt()));

        existing.setCode(incoming.getCode());
        existing.setDiscountType(incoming.getDiscountType());
        existing.setDiscountValue(incoming.getDiscountValue());
        existing.setMaxDiscount(incoming.getMaxDiscount());
        existing.setMinOrderAmount(incoming.getMinOrderAmount());
        existing.setUsageLimit(incoming.getUsageLimit());
        existing.setStartsAt(incoming.getStartsAt());
        existing.setEndsAt(incoming.getEndsAt());
        Voucher saved = voucherDAO.save(existing);
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_VOUCHER,
                "Cập nhật mã giảm giá #" + saved.getId() + " (" + saved.getCode() + ")",
                AUDIT_PAGE,
                "Chỉnh sửa",
                "#" + saved.getId() + " — " + saved.getCode(),
                null,
                diffs);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> delete(@PathVariable Integer id) {
        Voucher existing = voucherDAO.findById(id).orElse(null);
        if (existing == null && !voucherDAO.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        String voucherCode = existing != null ? existing.getCode() : ("#" + id);
        try {
            voucherDAO.deleteById(id);
            voucherDAO.flush();
            AuditLogBuilder.logSafely(
                    userHistoryService,
                    httpRequest,
                    UserActionType.DELETE_VOUCHER,
                    "Xóa mã giảm giá #" + id + " (" + voucherCode + ")",
                    AUDIT_PAGE,
                    "Xóa vĩnh viễn",
                    "#" + id + " — " + voucherCode,
                    null,
                    null);
            return ResponseEntity.ok(new MessageResponse("Đã xóa mã giảm giá."));
        } catch (DataIntegrityViolationException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new MessageResponse(
                            "Voucher đã được sử dụng trong đơn hàng nên không thể xóa vĩnh viễn. Bạn có thể chỉnh ngày kết thúc về quá khứ để ngừng áp dụng."));
        }
    }

    private String normalizeAndValidatePayload(Voucher payload, Voucher existing) {
        if (payload == null) {
            return "Dữ liệu mã giảm giá không hợp lệ.";
        }
        String rawCode = payload.getCode() != null ? payload.getCode().trim().toUpperCase(Locale.ROOT) : "";
        if (rawCode.isEmpty()) {
            return "Mã giảm giá không được để trống!";
        }
        if (!CODE_PATTERN.matcher(rawCode).matches()) {
            return "Mã giảm giá chỉ gồm chữ không dấu, số, dấu '-' hoặc '_' (3–30 ký tự).";
        }
        payload.setCode(rawCode);

        String type = payload.getDiscountType() != null
                ? payload.getDiscountType().trim().toUpperCase(Locale.ROOT)
                : "";
        if (!"PERCENT".equals(type) && !"AMOUNT".equals(type)) {
            return "Loại giảm giá phải là PERCENT (%) hoặc AMOUNT (VNĐ).";
        }
        payload.setDiscountType(type);

        if (payload.getDiscountValue() == null || payload.getDiscountValue().compareTo(BigDecimal.ZERO) <= 0) {
            return "Giá trị giảm phải lớn hơn 0.";
        }
        if ("PERCENT".equals(type) && payload.getDiscountValue().compareTo(BigDecimal.valueOf(100)) > 0) {
            return "Mức giảm theo phần trăm không được vượt quá 100%.";
        }

        if ("AMOUNT".equals(type)) {
            payload.setMaxDiscount(null);
        } else if (payload.getMaxDiscount() != null && payload.getMaxDiscount().compareTo(BigDecimal.ZERO) <= 0) {
            return "Mức giảm tối đa phải lớn hơn 0 (hoặc để trống nếu không giới hạn).";
        }

        if (payload.getMinOrderAmount() == null) {
            payload.setMinOrderAmount(BigDecimal.ZERO);
        } else if (payload.getMinOrderAmount().compareTo(BigDecimal.ZERO) < 0) {
            return "Giá trị đơn hàng tối thiểu không được âm.";
        }

        if (payload.getUsageLimit() != null) {
            if (payload.getUsageLimit() < 1) {
                return "Giới hạn lượt sử dụng phải lớn hơn hoặc bằng 1 (hoặc để trống nếu không giới hạn).";
            }
            int currentUsed = existing != null && existing.getUsedCount() != null ? existing.getUsedCount() : 0;
            if (payload.getUsageLimit() < currentUsed) {
                return "Giới hạn lượt sử dụng không được nhỏ hơn số lượt đã dùng (" + currentUsed + ").";
            }
        }

        if (payload.getStartsAt() == null || payload.getEndsAt() == null) {
            return "Vui lòng chọn đầy đủ thời gian bắt đầu và kết thúc.";
        }
        if (!payload.getEndsAt().isAfter(payload.getStartsAt())) {
            return "Thời gian kết thúc phải sau thời gian bắt đầu.";
        }
        return null;
    }

    public static String validateVoucherEligibility(Voucher voucher, BigDecimal subtotal, LocalDateTime now) {
        if (voucher.isNotStarted(now)) {
            return String.format("Mã %s chưa đến thời gian áp dụng (bắt đầu từ %s).",
                    voucher.getCode(), voucher.getStartsAt().format(VN_DATETIME_FMT));
        }
        if (voucher.isExpired(now)) {
            return String.format("Mã %s đã hết hạn sử dụng.", voucher.getCode());
        }
        if (voucher.isExhausted()) {
            return String.format("Mã %s đã hết lượt sử dụng.", voucher.getCode());
        }
        BigDecimal minOrder = voucher.getMinOrderAmount() != null ? voucher.getMinOrderAmount() : BigDecimal.ZERO;
        BigDecimal safeSub = subtotal != null ? subtotal : BigDecimal.ZERO;
        if (safeSub.compareTo(minOrder) < 0) {
            BigDecimal diff = minOrder.subtract(safeSub);
            return String.format("Mã %s áp dụng cho đơn từ %,.0f₫ (cần mua thêm %,.0f₫).",
                    voucher.getCode(), minOrder.doubleValue(), diff.doubleValue());
        }
        return null;
    }

    public static BigDecimal computeDiscount(Voucher voucher, BigDecimal subtotal) {
        if (voucher == null || subtotal == null || subtotal.compareTo(BigDecimal.ZERO) <= 0
                || voucher.getDiscountValue() == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal raw = "PERCENT".equalsIgnoreCase(voucher.getDiscountType())
                ? subtotal.multiply(voucher.getDiscountValue())
                        .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
                : voucher.getDiscountValue().setScale(0, RoundingMode.HALF_UP);
        if ("PERCENT".equalsIgnoreCase(voucher.getDiscountType())
                && voucher.getMaxDiscount() != null
                && voucher.getMaxDiscount().compareTo(BigDecimal.ZERO) > 0
                && raw.compareTo(voucher.getMaxDiscount()) > 0) {
            raw = voucher.getMaxDiscount().setScale(0, RoundingMode.HALF_UP);
        }
        if (raw.compareTo(subtotal) > 0) {
            raw = subtotal.setScale(0, RoundingMode.HALF_UP);
        }
        return raw.max(BigDecimal.ZERO);
    }

    private String resolveAuthenticatedUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return null;
        }
        Object principal = auth.getPrincipal();
        if (principal instanceof UserDetailsImpl userDetails) {
            return userDetails.getId();
        }
        return null;
    }
}
