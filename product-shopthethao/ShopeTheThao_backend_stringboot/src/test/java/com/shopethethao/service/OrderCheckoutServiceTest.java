package com.shopethethao.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import com.shopethethao.modules.vouchers.Voucher;
import com.shopethethao.modules.vouchers.VoucherAPI;
import com.shopethethao.modules.vouchers.VoucherDAO;

import com.shopethethao.auth.otp.util.EmailUtil;
import com.shopethethao.dto.CreateInvoiceRequest;
import com.shopethethao.dto.InvoiceAllDTO;
import com.shopethethao.dto.UpdateStatusRequest;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.cancelReason.CancelReason;
import com.shopethethao.modules.cancelReason.CancelReasonDAO;
import com.shopethethao.modules.detailed_invoices.DetailedInvoices;
import com.shopethethao.modules.detailed_invoices.DetailedInvoicesDAO;
import com.shopethethao.modules.invoices.Invoice;
import com.shopethethao.modules.invoices.InvoiceAPI;
import com.shopethethao.modules.invoices.InvoiceDAO;
import com.shopethethao.modules.invoices.InvoiceStatus;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.productSizes.ProductSizeDAO;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.products.ProductsDAO;
import com.shopethethao.modules.size.Size;
import com.shopethethao.modules.size.SizeDAO;

@ExtendWith(MockitoExtension.class)
class OrderCheckoutServiceTest {

    @Mock private AccountDAO accountDAO;
    @Mock private ProductsDAO productsDAO;
    @Mock private ProductSizeDAO productSizeDAO;
    @Mock private InvoiceDAO invoiceDAO;
    @Mock private DetailedInvoicesDAO detailedInvoicesDAO;
    @Mock private CancelReasonDAO cancelReasonDAO;
    @Mock private SizeDAO sizeDAO;
    @Mock private TransactionTemplate transactionTemplate;
    @Mock private EmailUtil emailUtil;

    @InjectMocks
    private OrderCheckoutService checkoutService;

    private Account activeCustomer;
    private Product runningShoe;
    private Size size42;
    private ProductSize shoeSize42;

    @BeforeEach
    void setUp() {
        activeCustomer = new Account();
        activeCustomer.setId("user1");
        activeCustomer.setFullname("Nguyen Van Test");
        activeCustomer.setEmail("customer@stylestore.vn");
        activeCustomer.setStatus(1);

        runningShoe = new Product();
        runningShoe.setId(1);
        runningShoe.setName("Giay Chay Bo Pro");
        runningShoe.setSlug("giay-chay-bo-pro");
        runningShoe.setStatus(true);
        runningShoe.setQuantity(10);
        runningShoe.setPrice(new BigDecimal("1000000"));

        size42 = new Size();
        size42.setId(1);
        size42.setName("42");

        shoeSize42 = new ProductSize();
        shoeSize42.setId(10);
        shoeSize42.setSku("SS-1-42");
        shoeSize42.setProduct(runningShoe);
        shoeSize42.setSize(size42);
        shoeSize42.setQuantity(5);
        shoeSize42.setPrice(new BigDecimal("1000000"));
        shoeSize42.setIsActive(true);
        runningShoe.setSizes(List.of(shoeSize42));
    }

    @Test
    void calculateServerVoucherDiscount_validatesCodesAndThresholds() {
        VoucherDAO voucherDAOMock = mock(VoucherDAO.class);
        ReflectionTestUtils.setField(checkoutService, "voucherDAO", voucherDAOMock);
        try {
            LocalDateTime now = VoucherAPI.nowVn();
            Voucher sport10 = buildPercentVoucher(1, "SPORT10", 10, 500000, 300000, now);
            Voucher style15 = buildPercentVoucher(2, "STYLESTORE15", 15, 1500000, 500000, now);
            Voucher run20 = buildPercentVoucher(3, "RUN20", 20, 3000000, 1000000, now);
            when(voucherDAOMock.findByCodeIgnoreCase("SPORT10")).thenReturn(Optional.of(sport10));
            when(voucherDAOMock.findByCodeIgnoreCase("STYLESTORE15")).thenReturn(Optional.of(style15));
            when(voucherDAOMock.findByCodeIgnoreCase("RUN20")).thenReturn(Optional.of(run20));
            when(voucherDAOMock.findByCodeIgnoreCase("FAKE99")).thenReturn(Optional.empty());

            assertEquals(new BigDecimal("100000"),
                    checkoutService.calculateServerVoucherDiscount("SPORT10", new BigDecimal("1000000")));
            assertEquals(new BigDecimal("300000"),
                    checkoutService.calculateServerVoucherDiscount("STYLESTORE15", new BigDecimal("2000000")));
            assertEquals(new BigDecimal("800000"),
                    checkoutService.calculateServerVoucherDiscount("RUN20", new BigDecimal("4000000")));

            assertThrows(IllegalArgumentException.class, () ->
                    checkoutService.calculateServerVoucherDiscount("SPORT10", new BigDecimal("300000")));
            assertThrows(IllegalArgumentException.class, () ->
                    checkoutService.calculateServerVoucherDiscount("FAKE99", new BigDecimal("5000000")));
        } finally {
            ReflectionTestUtils.setField(checkoutService, "voucherDAO", null);
        }
    }

    private Voucher buildPercentVoucher(int id, String code, int pct, int minOrder, int maxDisc, LocalDateTime now) {
        Voucher v = new Voucher();
        v.setId(id);
        v.setCode(code);
        v.setDiscountType("PERCENT");
        v.setDiscountValue(BigDecimal.valueOf(pct));
        v.setMinOrderAmount(BigDecimal.valueOf(minOrder));
        v.setMaxDiscount(BigDecimal.valueOf(maxDisc));
        v.setStartsAt(now.minusDays(1));
        v.setEndsAt(now.plusDays(10));
        return v;
    }

    @Test
    void createOrderInternal_preventsOversellAndDoesNotSaveInvoice() {
        CreateInvoiceRequest req = buildRequest(1, 1, 8, null); // only 5 in stock
        when(accountDAO.findById("user1")).thenReturn(Optional.of(activeCustomer));
        when(productSizeDAO.findByProductIdAndSizeIdForUpdate(1, 1)).thenReturn(Optional.of(shoeSize42));

        IllegalStateException ex = assertThrows(IllegalStateException.class,
                () -> checkoutService.createOrderInternal("user1", req));
        assertTrue(ex.getMessage().contains("không đủ tồn kho"));
        verify(invoiceDAO, never()).save(any());
    }

    @Test
    void createOrderIdempotent_reusesResultAndPreventsDuplicateOrders() throws Exception {
        VoucherDAO voucherDAOMock = mock(VoucherDAO.class);
        ReflectionTestUtils.setField(checkoutService, "voucherDAO", voucherDAOMock);
        try {
            Voucher sport10 = buildPercentVoucher(1, "SPORT10", 10, 500000, 300000, VoucherAPI.nowVn());
            CreateInvoiceRequest req = buildRequest(1, 1, 2, "SPORT10");
            when(transactionTemplate.execute(any())).thenAnswer(inv -> {
                @SuppressWarnings("unchecked")
                TransactionCallback<InvoiceAllDTO> cb = inv.getArgument(0);
                return cb.doInTransaction(null);
            });
            when(accountDAO.findById("user1")).thenReturn(Optional.of(activeCustomer));
            when(productSizeDAO.findByProductIdAndSizeIdForUpdate(1, 1)).thenReturn(Optional.of(shoeSize42));
            when(voucherDAOMock.findByCodeForUpdate("SPORT10")).thenReturn(Optional.of(sport10));
            when(invoiceDAO.save(any(Invoice.class))).thenAnswer(inv -> {
                Invoice i = inv.getArgument(0);
                i.setId(99);
                return i;
            });
            when(detailedInvoicesDAO.save(any(DetailedInvoices.class))).thenAnswer(inv -> {
                DetailedInvoices d = inv.getArgument(0);
                d.setId(501);
                return d;
            });

            InvoiceAllDTO first = checkoutService.createOrderIdempotent("user1", req, "idem-key-1");
            InvoiceAllDTO second = checkoutService.createOrderIdempotent("user1", req, "idem-key-1");

            assertEquals(99, first.getId());
            assertEquals(99, second.getId());
            // 2 * 1,000,000 = 2,000,000; SPORT10 (-10% = -200,000); free ship => 1,800,000.00
            assertEquals(new BigDecimal("1800000.00"), first.getTotalAmount());
            assertEquals(3, shoeSize42.getQuantity());
            verify(invoiceDAO, times(1)).save(any(Invoice.class));
            verify(emailUtil, timeout(2000).times(1))
                    .sendOrderConfirmationEmail(eq("customer@stylestore.vn"), any(InvoiceAllDTO.class));
        } finally {
            ReflectionTestUtils.setField(checkoutService, "voucherDAO", null);
        }
    }

    @Test
    void updateInvoiceStatus_blocksCustomerModifyingAnotherUsersOrder() {
        Invoice invoice = new Invoice();
        invoice.setId(77);
        invoice.setUser(activeCustomer);
        invoice.setStatus(InvoiceStatus.PENDING);

        UpdateStatusRequest req = new UpdateStatusRequest();
        req.setStatus(InvoiceStatus.CANCELLED);
        req.setCancelReasonId(1);

        when(invoiceDAO.findByIdForUpdate(77)).thenReturn(Optional.of(invoice));

        assertThrows(AccessDeniedException.class,
                () -> checkoutService.updateInvoiceStatus(77, req, "otherUser", false));
    }

    @Test
    void updateInvoiceStatus_cancelRestoresInventoryStock() {
        Invoice invoice = new Invoice();
        invoice.setId(88);
        invoice.setUser(activeCustomer);
        invoice.setStatus(InvoiceStatus.PENDING);

        DetailedInvoices line = new DetailedInvoices();
        line.setInvoice(invoice);
        line.setVariant(shoeSize42);
        line.setProductName(runningShoe.getName());
        line.setSku(shoeSize42.getSku());
        line.setSizeName(size42.getName());
        line.setQuantity(2);

        CancelReason reason = new CancelReason();
        reason.setId(1);
        reason.setReason("Doi y");

        UpdateStatusRequest req = new UpdateStatusRequest();
        req.setStatus(InvoiceStatus.CANCELLED);
        req.setCancelReasonId(1);

        when(invoiceDAO.findByIdForUpdate(88)).thenReturn(Optional.of(invoice));
        when(cancelReasonDAO.findById(1)).thenReturn(Optional.of(reason));
        when(detailedInvoicesDAO.findByInvoiceId(88)).thenReturn(Collections.singletonList(line));
        when(productSizeDAO.findByIdForUpdate(10)).thenReturn(Optional.of(shoeSize42));

        checkoutService.updateInvoiceStatus(88, req, "user1", false);

        assertEquals(InvoiceStatus.CANCELLED, invoice.getStatus());
        assertEquals(7, shoeSize42.getQuantity()); // 5 + 2 restored
        verify(invoiceDAO).save(invoice);
    }

    @Test
    void createOrderInternal_deductsExactFixedAmountVoucherAndIncrementsUsedCount() {
        VoucherDAO voucherDAOMock = mock(VoucherDAO.class);
        ReflectionTestUtils.setField(checkoutService, "voucherDAO", voucherDAOMock);
        try {
            LocalDateTime now = VoucherAPI.nowVn();
            Voucher holidayVoucher = new Voucher();
            holidayVoucher.setId(55);
            holidayVoucher.setCode("LE3004");
            holidayVoucher.setDiscountType("AMOUNT");
            holidayVoucher.setDiscountValue(new BigDecimal("150000"));
            holidayVoucher.setMinOrderAmount(new BigDecimal("500000"));
            holidayVoucher.setUsageLimit(100);
            holidayVoucher.setUsedCount(4);
            holidayVoucher.setStartsAt(now.minusDays(1));
            holidayVoucher.setEndsAt(now.plusDays(5));

            CreateInvoiceRequest req = buildRequest(1, 1, 1, "le3004"); // 1 * 1,000,000 = 1,000,000
            when(accountDAO.findById("user1")).thenReturn(Optional.of(activeCustomer));
            when(productSizeDAO.findByProductIdAndSizeIdForUpdate(1, 1)).thenReturn(Optional.of(shoeSize42));
            when(voucherDAOMock.findByCodeForUpdate("LE3004")).thenReturn(Optional.of(holidayVoucher));
            when(invoiceDAO.save(any(Invoice.class))).thenAnswer(inv -> {
                Invoice i = inv.getArgument(0);
                i.setId(120);
                return i;
            });
            when(detailedInvoicesDAO.save(any(DetailedInvoices.class))).thenAnswer(inv -> inv.getArgument(0));

            InvoiceAllDTO order = checkoutService.createOrderInternal("user1", req);

            // 1,000,000 - 150,000 (fixed AMOUNT) + 0 shipping = 850,000.00
            assertEquals(new BigDecimal("1000000.00"), order.getSubtotal());
            assertEquals(new BigDecimal("150000.00"), order.getDiscountAmount());
            assertEquals(new BigDecimal("850000.00"), order.getTotalAmount());
            assertEquals(5, holidayVoucher.getUsedCount());
            verify(voucherDAOMock).save(holidayVoucher);
        } finally {
            ReflectionTestUtils.setField(checkoutService, "voucherDAO", null);
        }
    }

    @Test
    void createOrderInternal_rejectsReusedVoucherBySameUser() {
        VoucherDAO voucherDAOMock = mock(VoucherDAO.class);
        ReflectionTestUtils.setField(checkoutService, "voucherDAO", voucherDAOMock);
        try {
            LocalDateTime now = VoucherAPI.nowVn();
            Voucher holidayVoucher = new Voucher();
            holidayVoucher.setId(55);
            holidayVoucher.setCode("LE3004");
            holidayVoucher.setDiscountType("AMOUNT");
            holidayVoucher.setDiscountValue(new BigDecimal("150000"));
            holidayVoucher.setMinOrderAmount(new BigDecimal("500000"));
            holidayVoucher.setUsageLimit(100);
            holidayVoucher.setUsedCount(4);
            holidayVoucher.setStartsAt(now.minusDays(1));
            holidayVoucher.setEndsAt(now.plusDays(5));

            CreateInvoiceRequest req = buildRequest(1, 1, 1, "LE3004");
            when(accountDAO.findById("user1")).thenReturn(Optional.of(activeCustomer));
            when(productSizeDAO.findByProductIdAndSizeIdForUpdate(1, 1)).thenReturn(Optional.of(shoeSize42));
            when(voucherDAOMock.findByCodeForUpdate("LE3004")).thenReturn(Optional.of(holidayVoucher));
            when(invoiceDAO.existsByUser_IdAndVoucher_IdAndStatusNotIn(
                    "user1", 55, VoucherAPI.REVERSED_INVOICE_STATUSES)).thenReturn(true);

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> checkoutService.createOrderInternal("user1", req));

            assertTrue(ex.getMessage().contains("đã sử dụng mã giảm giá"));
            verify(voucherDAOMock, never()).save(any(Voucher.class));
            verify(invoiceDAO, never()).save(any(Invoice.class));
        } finally {
            ReflectionTestUtils.setField(checkoutService, "voucherDAO", null);
        }
    }

    private CreateInvoiceRequest buildRequest(int productId, int sizeId, int qty, String coupon) {
        CreateInvoiceRequest req = new CreateInvoiceRequest();
        req.setAddress("123 Le Loi, Q1, TP.HCM");
        req.setPaymentMethod("COD");
        req.setCouponCode(coupon);
        CreateInvoiceRequest.OrderItemRequest item = new CreateInvoiceRequest.OrderItemRequest();
        item.setProductId(productId);
        item.setSizeId(sizeId);
        item.setQuantity(qty);
        req.setItems(List.of(item));
        return req;
    }

    @Test
    @SuppressWarnings("unchecked")
    void invoiceSummary_handlesEmptyOrdersMixedStatusesAndAscendingDailyRevenue() throws Exception {
        InvoiceAPI api = new InvoiceAPI();
        ReflectionTestUtils.setField(api, "invoiceDAO", invoiceDAO);

        // Method-level RBAC check matches /get/all
        var preAuth = InvoiceAPI.class.getMethod("getInvoiceSummary")
                .getAnnotation(org.springframework.security.access.prepost.PreAuthorize.class);
        assertNotNull(preAuth);
        assertTrue(preAuth.value().contains("ADMIN") && !preAuth.value().contains("USER"));

        // 1) Empty DB: no division by zero
        when(invoiceDAO.aggregateSummaryByStatus()).thenReturn(Collections.emptyList());
        when(invoiceDAO.aggregateRecentDailyRevenue()).thenReturn(Collections.emptyList());
        var empty = api.getInvoiceSummary().getBody();
        assertNotNull(empty);
        assertEquals(0L, empty.get("totalOrders"));
        assertEquals(0L, empty.get("validOrders"));
        assertEquals(BigDecimal.ZERO, empty.get("totalRevenue"));
        assertEquals(0L, empty.get("avgOrderValue"));
        assertEquals(0L, empty.get("successRate"));
        assertTrue(((List<?>) empty.get("dailyRevenue")).isEmpty());

        // 2) Mixed all 6 statuses + DESC native rows reversed to ASC
        when(invoiceDAO.aggregateSummaryByStatus()).thenReturn(List.of(
                new Object[]{InvoiceStatus.PENDING, 2L, new BigDecimal("500000")},
                new Object[]{InvoiceStatus.CONFIRMED, 1L, new BigDecimal("300000")},
                new Object[]{InvoiceStatus.SHIPPING, 1L, new BigDecimal("400000")},
                new Object[]{InvoiceStatus.DELIVERED, 4L, new BigDecimal("2000000")},
                new Object[]{InvoiceStatus.CANCELLED, 1L, new BigDecimal("999999")},
                new Object[]{InvoiceStatus.RETURNED, 1L, new BigDecimal("888888")}));
        when(invoiceDAO.aggregateRecentDailyRevenue()).thenReturn(List.of(
                new Object[]{"2026-12-26", new BigDecimal("1200000"), 3L},
                new Object[]{"2026-12-25", new BigDecimal("2000000"), 5L}));

        var body = api.getInvoiceSummary().getBody();
        assertNotNull(body);
        assertEquals(10L, body.get("totalOrders"));
        assertEquals(8L, body.get("validOrders"));
        assertEquals(new BigDecimal("3200000"), body.get("totalRevenue"));
        assertEquals(400000L, body.get("avgOrderValue")); // 3,200,000 / 8
        assertEquals(40L, body.get("successRate")); // 4 / 10 = 40%

        var counts = (java.util.Map<String, Long>) body.get("statusCounts");
        assertEquals(2L, counts.get("PENDING"));
        assertEquals(1L, counts.get("CONFIRMED"));
        assertEquals(1L, counts.get("SHIPPING"));
        assertEquals(4L, counts.get("DELIVERED"));
        assertEquals(1L, counts.get("CANCELLED"));
        assertEquals(1L, counts.get("RETURNED"));

        var daily = (List<java.util.Map<String, Object>>) body.get("dailyRevenue");
        assertEquals(2, daily.size());
        assertEquals("2026-12-25", daily.get(0).get("date"));
        assertEquals("25/12", daily.get(0).get("label"));
        assertEquals("2026-12-26", daily.get(1).get("date"));
        assertEquals("26/12", daily.get(1).get("label"));
    }
}
