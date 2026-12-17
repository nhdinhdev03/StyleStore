package com.shopethethao.modules.vouchers;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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

@RestController
@RequestMapping("/api/vouchers")
public class VoucherAPI {

    @Autowired
    private VoucherDAO voucherDAO;

    @GetMapping("/active")
    public ResponseEntity<List<Voucher>> getActiveVouchers() {
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        return ResponseEntity.ok(voucherDAO.findActiveVouchers(nowUtc));
    }

    @GetMapping("/validate")
    public ResponseEntity<?> validateVoucher(
            @RequestParam("code") String code,
            @RequestParam(value = "subtotal", defaultValue = "0") BigDecimal subtotal) {
        if (code == null || code.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập mã giảm giá."));
        }
        Voucher voucher = voucherDAO.findByCodeIgnoreCase(code.trim()).orElse(null);
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        if (voucher == null || !voucher.isCurrentlyActive(nowUtc)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse("Mã giảm giá không hợp lệ hoặc đã hết hạn."));
        }
        if (subtotal.compareTo(voucher.getMinOrderAmount()) < 0) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse(String.format("Mã %s áp dụng cho đơn từ %,.0f₫.",
                            voucher.getCode(), voucher.getMinOrderAmount().doubleValue())));
        }

        BigDecimal discount = computeDiscount(voucher, subtotal);
        Map<String, Object> result = new HashMap<>();
        result.put("id", voucher.getId());
        result.put("code", voucher.getCode());
        result.put("discountType", voucher.getDiscountType());
        result.put("discountValue", voucher.getDiscountValue());
        result.put("maxDiscount", voucher.getMaxDiscount());
        result.put("minOrderAmount", voucher.getMinOrderAmount());
        result.put("discountAmount", discount);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/get/all")
    public ResponseEntity<List<Voucher>> findAll() {
        return ResponseEntity.ok(voucherDAO.findAll(Sort.by(Sort.Order.desc("id"))));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Voucher voucher) {
        if (voucher.getCode() == null || voucher.getCode().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Mã giảm giá không được để trống!"));
        }
        voucher.setCode(voucher.getCode().trim().toUpperCase());
        if (voucherDAO.findByCodeIgnoreCase(voucher.getCode()).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(new MessageResponse("Mã giảm giá đã tồn tại!"));
        }
        if (voucher.getUsedCount() == null) voucher.setUsedCount(0);
        if (voucher.getMinOrderAmount() == null) voucher.setMinOrderAmount(BigDecimal.ZERO);
        return ResponseEntity.status(HttpStatus.CREATED).body(voucherDAO.save(voucher));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Integer id, @RequestBody Voucher incoming) {
        Voucher existing = voucherDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        if (incoming.getCode() != null && !incoming.getCode().trim().isEmpty()) {
            existing.setCode(incoming.getCode().trim().toUpperCase());
        }
        if (incoming.getDiscountType() != null) existing.setDiscountType(incoming.getDiscountType());
        if (incoming.getDiscountValue() != null) existing.setDiscountValue(incoming.getDiscountValue());
        existing.setMaxDiscount(incoming.getMaxDiscount());
        if (incoming.getMinOrderAmount() != null) existing.setMinOrderAmount(incoming.getMinOrderAmount());
        existing.setUsageLimit(incoming.getUsageLimit());
        if (incoming.getStartsAt() != null) existing.setStartsAt(incoming.getStartsAt());
        if (incoming.getEndsAt() != null) existing.setEndsAt(incoming.getEndsAt());
        return ResponseEntity.ok(voucherDAO.save(existing));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Integer id) {
        if (!voucherDAO.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        voucherDAO.deleteById(id);
        return ResponseEntity.ok(new MessageResponse("Đã xóa mã giảm giá."));
    }

    public static BigDecimal computeDiscount(Voucher voucher, BigDecimal subtotal) {
        BigDecimal raw = "PERCENT".equalsIgnoreCase(voucher.getDiscountType())
                ? subtotal.multiply(voucher.getDiscountValue())
                        .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
                : voucher.getDiscountValue().setScale(0, RoundingMode.HALF_UP);
        if (voucher.getMaxDiscount() != null && voucher.getMaxDiscount().compareTo(BigDecimal.ZERO) > 0
                && raw.compareTo(voucher.getMaxDiscount()) > 0) {
            raw = voucher.getMaxDiscount().setScale(0, RoundingMode.HALF_UP);
        }
        if (raw.compareTo(subtotal) > 0) {
            raw = subtotal;
        }
        return raw.max(BigDecimal.ZERO);
    }
}
