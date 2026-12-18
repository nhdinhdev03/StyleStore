package com.shopethethao.modules.vouchers;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.auth.security.user.entity.UserDetailsImpl;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.invoices.InvoiceDAO;

@ExtendWith(MockitoExtension.class)
class VoucherAPITest {

    @Mock
    private VoucherDAO voucherDAO;

    @Mock
    private InvoiceDAO invoiceDAO;

    @InjectMocks
    private VoucherAPI voucherAPI;

    @Test
    void computeDiscount_handlesFixedAmountAndCapsAtSubtotal() {
        Voucher v = new Voucher();
        v.setCode("TET100K");
        v.setDiscountType("AMOUNT");
        v.setDiscountValue(new BigDecimal("100000"));

        assertEquals(new BigDecimal("100000"), VoucherAPI.computeDiscount(v, new BigDecimal("500000")));
        // Never exceeds product subtotal
        assertEquals(new BigDecimal("75000"), VoucherAPI.computeDiscount(v, new BigDecimal("75000")));
    }

    @Test
    void computeDiscount_handlesPercentWithAndWithoutMaxDiscountCap() {
        Voucher capped = new Voucher();
        capped.setCode("LE20");
        capped.setDiscountType("PERCENT");
        capped.setDiscountValue(new BigDecimal("20"));
        capped.setMaxDiscount(new BigDecimal("150000"));

        assertEquals(new BigDecimal("100000"), VoucherAPI.computeDiscount(capped, new BigDecimal("500000")));
        assertEquals(new BigDecimal("150000"), VoucherAPI.computeDiscount(capped, new BigDecimal("2000000")));

        Voucher uncapped = new Voucher();
        uncapped.setCode("FLASH10");
        uncapped.setDiscountType("PERCENT");
        uncapped.setDiscountValue(new BigDecimal("10"));
        uncapped.setMaxDiscount(null);

        assertEquals(new BigDecimal("250000"), VoucherAPI.computeDiscount(uncapped, new BigDecimal("2500000")));
    }

    @Test
    void validateVoucher_returnsSpecificReasonsForTimeUsageAndMinOrder() {
        LocalDateTime now = VoucherAPI.nowVn();

        Voucher upcoming = new Voucher();
        upcoming.setCode("TET2027");
        upcoming.setDiscountType("AMOUNT");
        upcoming.setDiscountValue(new BigDecimal("50000"));
        upcoming.setMinOrderAmount(BigDecimal.ZERO);
        upcoming.setStartsAt(now.plusDays(3));
        upcoming.setEndsAt(now.plusDays(10));
        when(voucherDAO.findByCodeIgnoreCase("TET2027")).thenReturn(Optional.of(upcoming));

        ResponseEntity<?> upcomingRes = voucherAPI.validateVoucher("tet2027", new BigDecimal("500000"));
        assertEquals(HttpStatus.BAD_REQUEST, upcomingRes.getStatusCode());

        Voucher expired = new Voucher();
        expired.setCode("OLD50K");
        expired.setDiscountType("AMOUNT");
        expired.setDiscountValue(new BigDecimal("50000"));
        expired.setMinOrderAmount(BigDecimal.ZERO);
        expired.setStartsAt(now.minusDays(10));
        expired.setEndsAt(now.minusDays(1));
        when(voucherDAO.findByCodeIgnoreCase("OLD50K")).thenReturn(Optional.of(expired));

        ResponseEntity<?> expiredRes = voucherAPI.validateVoucher("OLD50K", new BigDecimal("500000"));
        assertEquals(HttpStatus.BAD_REQUEST, expiredRes.getStatusCode());

        Voucher exhausted = new Voucher();
        exhausted.setCode("LIMIT1");
        exhausted.setDiscountType("AMOUNT");
        exhausted.setDiscountValue(new BigDecimal("50000"));
        exhausted.setMinOrderAmount(BigDecimal.ZERO);
        exhausted.setUsageLimit(5);
        exhausted.setUsedCount(5);
        exhausted.setStartsAt(now.minusDays(1));
        exhausted.setEndsAt(now.plusDays(5));
        when(voucherDAO.findByCodeIgnoreCase("LIMIT1")).thenReturn(Optional.of(exhausted));

        ResponseEntity<?> exhaustedRes = voucherAPI.validateVoucher("LIMIT1", new BigDecimal("500000"));
        assertEquals(HttpStatus.BAD_REQUEST, exhaustedRes.getStatusCode());

        Voucher valid = new Voucher();
        valid.setId(9);
        valid.setCode("NOEL100K");
        valid.setDiscountType("AMOUNT");
        valid.setDiscountValue(new BigDecimal("100000"));
        valid.setMinOrderAmount(new BigDecimal("300000"));
        valid.setUsageLimit(50);
        valid.setUsedCount(1);
        valid.setStartsAt(now.minusHours(2));
        valid.setEndsAt(now.plusDays(5));
        when(voucherDAO.findByCodeIgnoreCase("NOEL100K")).thenReturn(Optional.of(valid));

        ResponseEntity<?> belowMinRes = voucherAPI.validateVoucher("NOEL100K", new BigDecimal("200000"));
        assertEquals(HttpStatus.BAD_REQUEST, belowMinRes.getStatusCode());

        ResponseEntity<?> okRes = voucherAPI.validateVoucher("noel100k", new BigDecimal("500000"));
        assertEquals(HttpStatus.OK, okRes.getStatusCode());
        @SuppressWarnings("unchecked")
        Map<String, Object> body = (Map<String, Object>) okRes.getBody();
        assertNotNull(body);
        assertEquals(new BigDecimal("100000"), body.get("discountAmount"));
        assertEquals(new BigDecimal("400000"), body.get("finalSubtotal"));
    }

    @Test
    void createVoucher_validatesDateWindowPercentAndDuplicates() {
        LocalDateTime now = VoucherAPI.nowVn();

        Voucher badDates = new Voucher();
        badDates.setCode("BADDATE");
        badDates.setDiscountType("AMOUNT");
        badDates.setDiscountValue(new BigDecimal("50000"));
        badDates.setStartsAt(now.plusDays(5));
        badDates.setEndsAt(now.plusDays(1));
        assertEquals(HttpStatus.BAD_REQUEST, voucherAPI.create(badDates).getStatusCode());

        Voucher overPercent = new Voucher();
        overPercent.setCode("OVER150");
        overPercent.setDiscountType("PERCENT");
        overPercent.setDiscountValue(new BigDecimal("150"));
        overPercent.setStartsAt(now);
        overPercent.setEndsAt(now.plusDays(2));
        assertEquals(HttpStatus.BAD_REQUEST, voucherAPI.create(overPercent).getStatusCode());

        Voucher dup = new Voucher();
        dup.setCode("SPORT10");
        dup.setDiscountType("PERCENT");
        dup.setDiscountValue(new BigDecimal("10"));
        dup.setStartsAt(now);
        dup.setEndsAt(now.plusDays(2));
        when(voucherDAO.findByCodeIgnoreCase("SPORT10")).thenReturn(Optional.of(dup));
        assertEquals(HttpStatus.CONFLICT, voucherAPI.create(dup).getStatusCode());

        Voucher good = new Voucher();
        good.setCode(" holiday2026 ");
        good.setDiscountType("amount");
        good.setDiscountValue(new BigDecimal("80000"));
        good.setMaxDiscount(new BigDecimal("999999")); // should be cleared for AMOUNT
        good.setStartsAt(now);
        good.setEndsAt(now.plusDays(7));
        when(voucherDAO.findByCodeIgnoreCase("HOLIDAY2026")).thenReturn(Optional.empty());
        when(voucherDAO.save(any(Voucher.class))).thenAnswer(inv -> inv.getArgument(0));

        ResponseEntity<?> created = voucherAPI.create(good);
        assertEquals(HttpStatus.CREATED, created.getStatusCode());
        Voucher saved = (Voucher) created.getBody();
        assertNotNull(saved);
        assertEquals("HOLIDAY2026", saved.getCode());
        assertEquals("AMOUNT", saved.getDiscountType());
        assertNull(saved.getMaxDiscount());
        assertEquals(0, saved.getUsedCount());
    }

    @Test
    void deleteVoucher_returnsConflictWhenReferencedByInvoices() {
        when(voucherDAO.existsById(1)).thenReturn(true);
        doThrow(new DataIntegrityViolationException("FK_Invoices_Voucher")).when(voucherDAO).deleteById(1);

        ResponseEntity<?> res = voucherAPI.delete(1);
        assertEquals(HttpStatus.CONFLICT, res.getStatusCode());
    }

    @Test
    void validateVoucher_rejectsAlreadyUsedVoucherAndMultiCodeInput() {
        ResponseEntity<?> multiRes = voucherAPI.validateVoucher("SPORT10,NOEL100K", new BigDecimal("500000"));
        assertEquals(HttpStatus.BAD_REQUEST, multiRes.getStatusCode());
        assertTrue(((MessageResponse) multiRes.getBody()).getMessage().contains("1 mã giảm giá"));

        LocalDateTime now = VoucherAPI.nowVn();
        Voucher valid = new Voucher();
        valid.setId(9);
        valid.setCode("NOEL100K");
        valid.setDiscountType("AMOUNT");
        valid.setDiscountValue(new BigDecimal("100000"));
        valid.setMinOrderAmount(new BigDecimal("300000"));
        valid.setUsageLimit(50);
        valid.setUsedCount(1);
        valid.setStartsAt(now.minusHours(2));
        valid.setEndsAt(now.plusDays(5));

        when(voucherDAO.findByCodeIgnoreCase("NOEL100K")).thenReturn(Optional.of(valid));
        when(invoiceDAO.existsByUser_IdAndVoucher_IdAndStatusNotIn(
                "u1", 9, VoucherAPI.REVERSED_INVOICE_STATUSES)).thenReturn(true);

        Account customer = new Account();
        customer.setId("u1");
        customer.setEmail("u1@stylestore.vn");
        customer.setStatus(1);
        customer.setVerified(true);
        customer.setRoles(Set.of());
        UserDetailsImpl principal = UserDetailsImpl.build(customer);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));
        try {
            ResponseEntity<?> reusedRes = voucherAPI.validateVoucher("NOEL100K", new BigDecimal("500000"));
            assertEquals(HttpStatus.BAD_REQUEST, reusedRes.getStatusCode());
            assertTrue(((MessageResponse) reusedRes.getBody()).getMessage().contains("đã sử dụng mã giảm giá"));
        } finally {
            SecurityContextHolder.clearContext();
        }
    }
}
