package com.shopethethao.modules.invoices;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import com.shopethethao.auth.security.AuthRateLimitService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.dto.CreateInvoiceRequest;
import com.shopethethao.dto.InvoiceAllDTO;
import com.shopethethao.dto.InvoiceListDTO;
import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.dto.UpdateStatusRequest;
import com.shopethethao.modules.detailed_invoices.DetailedInvoices;
import com.shopethethao.modules.detailed_invoices.DetailedInvoicesDAO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.OrderCheckoutService;
import com.shopethethao.service.CatalogCacheService;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;
import com.shopethethao.utils.VietnameseSearchUtil;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/invoice")
public class InvoiceAPI {

    private static final int MAX_PAGE_SIZE = 100;

    @Autowired
    private InvoiceDAO invoiceDAO;

    @Autowired
    private DetailedInvoicesDAO detailedInvoicesDAO;

    @Autowired
    private OrderCheckoutService orderCheckoutService;

    @Autowired
    private UserHistoryService userHistoryService;

    @Autowired
    private CatalogCacheService catalogCacheService;

    @Autowired(required = false)
    private AuthRateLimitService rateLimitService;

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> createInvoice(
            @Valid @RequestBody CreateInvoiceRequest request,
            @RequestHeader(value = "X-Idempotency-Key", required = false) String idempotencyKey,
            HttpServletRequest httpRequest) {
        String currentUserId = getAuthenticatedUserId();
        if (currentUserId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập để đặt hàng."));
        }
        if (rateLimitService != null && !isStaffOrAdmin()
                && !rateLimitService.allowRequest("checkout-user", currentUserId, 10, 10 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Bạn đã đặt quá nhiều đơn hàng trong thời gian ngắn. Vui lòng thử lại sau ít phút."));
        }
        InvoiceAllDTO created = orderCheckoutService.createOrderIdempotent(currentUserId, request, idempotencyKey);
        catalogCacheService.evict();
        String totalFmt = created != null && created.getTotalAmount() != null
                ? AuditLogBuilder.formatMoney(created.getTotalAmount())
                : "0₫";
        String paymentFmt = created != null && created.getPaymentMethod() != null ? created.getPaymentMethod() : "COD";
        AuditLogBuilder.logSafely(
                userHistoryService,
                currentUserId,
                httpRequest,
                UserActionType.CREATE_ORDER,
                "Đặt đơn hàng mới #" + (created != null ? created.getId() : 0) + " — Tổng tiền: " + totalFmt + " — Thanh toán: " + paymentFmt,
                "Đơn hàng",
                "Tạo đơn hàng",
                "Đơn hàng #" + (created != null ? created.getId() : 0),
                List.of(
                        AuditLogBuilder.kv("Tổng tiền", totalFmt),
                        AuditLogBuilder.kv("Thanh toán", paymentFmt),
                        AuditLogBuilder.kv("Người nhận", created != null ? created.getRecipientName() : "")),
                null,
                1);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/my-orders")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getMyOrders() {
        String currentUserId = getAuthenticatedUserId();
        if (currentUserId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập để xem lịch sử đơn hàng."));
        }
        List<InvoiceListDTO> orders = invoiceDAO.findByUser_IdOrderByOrderDateDesc(currentUserId)
                .stream()
                .map(this::convertToListDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(orders);
    }

    @GetMapping("/get/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @Transactional(readOnly = true)
    public ResponseEntity<List<InvoiceListDTO>> findAll() {
        List<InvoiceListDTO> invoices = invoiceDAO.findAll(PageRequest.of(0, 500, Sort.by(Sort.Order.desc("id"))))
                .getContent()
                .stream()
                .map(this::convertToListDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(invoices);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @Transactional(readOnly = true)
    public ResponseEntity<?> findAll(@RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit) {
        int pageNum = pageNo.orElse(1);
        if (pageNum < 1) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse("Số trang không hợp lệ."));
        }
        int pageSize = Math.min(Math.max(limit.orElse(10), 1), MAX_PAGE_SIZE);

        Sort sort = Sort.by(Sort.Order.desc("id"));
        Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);
        Page<Invoice> page = invoiceDAO.findAll(pageable);

        ResponseDTO<InvoiceListDTO> responseDTO = new ResponseDTO<>();
        responseDTO.setData(page.getContent().stream().map(this::convertToListDTO).collect(Collectors.toList()));
        responseDTO.setTotalItems(page.getTotalElements());
        responseDTO.setTotalPages(page.getTotalPages());

        return ResponseEntity.ok(responseDTO);
    }

    @GetMapping("/get/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> findById(@PathVariable Integer id) {
        Invoice invoice = invoiceDAO.findById(id).orElse(null);

        String currentUserId = getAuthenticatedUserId();
        boolean allowed = invoice != null && (isStaffOrAdmin()
                || (invoice.getUser() != null && invoice.getUser().getId().equals(currentUserId)));
        if (!allowed) {
            throw new NoSuchElementException("Không tìm thấy hóa đơn.");
        }

        List<DetailedInvoices> details = detailedInvoicesDAO.findByInvoiceId(invoice.getId());
        InvoiceAllDTO dto = orderCheckoutService.mapInvoiceToDetailDTO(invoice, details);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/counts")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<Map<String, Long>> getStatusCounts() {
        Pageable one = PageRequest.of(0, 1);
        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("pending", invoiceDAO.findByStatusIn(List.of(InvoiceStatus.PENDING, InvoiceStatus.CONFIRMED), one).getTotalElements());
        counts.put("shipping", invoiceDAO.findByStatus(InvoiceStatus.SHIPPING, one).getTotalElements());
        counts.put("delivered", invoiceDAO.findByStatus(InvoiceStatus.DELIVERED, one).getTotalElements());
        counts.put("cancelled", invoiceDAO.findByStatusIn(List.of(InvoiceStatus.CANCELLED, InvoiceStatus.RETURNED), one).getTotalElements());
        return ResponseEntity.ok(counts);
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getInvoiceSummary() {
        Map<String, Long> statusCounts = new LinkedHashMap<>();
        Map<String, BigDecimal> statusRevenue = new LinkedHashMap<>();
        for (InvoiceStatus st : InvoiceStatus.values()) {
            statusCounts.put(st.name(), 0L);
            statusRevenue.put(st.name(), BigDecimal.ZERO);
        }

        List<Object[]> rows = invoiceDAO.aggregateSummaryByStatus();
        if (rows != null) {
            for (Object[] row : rows) {
                if (row == null || row.length < 3 || row[0] == null) continue;
                String statusKey = row[0] instanceof InvoiceStatus st ? st.name() : String.valueOf(row[0]).toUpperCase();
                long count = row[1] instanceof Number n ? n.longValue() : 0L;
                BigDecimal revenue = toBigDecimal(row[2]);
                statusCounts.put(statusKey, count);
                statusRevenue.put(statusKey, revenue);
            }
        }

        long totalOrders = 0L;
        long validOrders = 0L;
        BigDecimal totalRevenue = BigDecimal.ZERO;
        for (Map.Entry<String, Long> entry : statusCounts.entrySet()) {
            String key = entry.getKey();
            long count = entry.getValue();
            totalOrders += count;
            if (!InvoiceStatus.CANCELLED.name().equals(key) && !InvoiceStatus.RETURNED.name().equals(key)) {
                validOrders += count;
                totalRevenue = totalRevenue.add(statusRevenue.getOrDefault(key, BigDecimal.ZERO));
            }
        }

        long deliveredOrders = statusCounts.getOrDefault(InvoiceStatus.DELIVERED.name(), 0L);
        long avgOrderValue = validOrders > 0
                ? totalRevenue.divide(BigDecimal.valueOf(validOrders), 0, RoundingMode.HALF_UP).longValue()
                : 0L;
        long successRate = totalOrders > 0
                ? Math.round((deliveredOrders * 100.0) / totalOrders)
                : 0L;

        List<Map<String, Object>> dailyRevenue = new ArrayList<>();
        List<Object[]> dailyRows = invoiceDAO.aggregateRecentDailyRevenue();
        if (dailyRows != null) {
            for (Object[] row : dailyRows) {
                if (row == null || row.length < 3 || row[0] == null) continue;
                String dateStr = String.valueOf(row[0]).trim();
                String label = dateStr.length() >= 10
                        ? dateStr.substring(8, 10) + "/" + dateStr.substring(5, 7)
                        : dateStr;
                Map<String, Object> point = new LinkedHashMap<>();
                point.put("date", dateStr);
                point.put("label", label);
                point.put("revenue", toBigDecimal(row[1]));
                point.put("orderCount", row[2] instanceof Number n ? n.longValue() : 0L);
                dailyRevenue.add(point);
            }
            // Native SQL orders DESC to fetch the latest 12 active days; reverse for ascending chart display
            Collections.reverse(dailyRevenue);
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalOrders", totalOrders);
        summary.put("validOrders", validOrders);
        summary.put("totalRevenue", totalRevenue);
        summary.put("avgOrderValue", avgOrderValue);
        summary.put("successRate", successRate);
        summary.put("statusCounts", statusCounts);
        summary.put("statusRevenue", statusRevenue);
        summary.put("dailyRevenue", dailyRevenue);
        return ResponseEntity.ok(summary);
    }

    private BigDecimal toBigDecimal(Object val) {
        if (val == null) return BigDecimal.ZERO;
        if (val instanceof BigDecimal bd) return bd;
        if (val instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        try {
            return new BigDecimal(String.valueOf(val));
        } catch (NumberFormatException ex) {
            return BigDecimal.ZERO;
        }
    }

    @Transactional(readOnly = true)
    @GetMapping("/pending")
    public ResponseEntity<?> getPendingInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "payment", defaultValue = "ALL") String payment,
            @RequestParam(value = "sortBy", defaultValue = "NEWEST") String sortBy) {
        return getInvoicesByStatuses(List.of(InvoiceStatus.PENDING, InvoiceStatus.CONFIRMED), pageNo, limit, search, payment, sortBy);
    }

    @GetMapping("/confirmed")
    public ResponseEntity<?> getConfirmedInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "payment", defaultValue = "ALL") String payment,
            @RequestParam(value = "sortBy", defaultValue = "NEWEST") String sortBy) {
        return getInvoicesByStatus(InvoiceStatus.CONFIRMED, pageNo, limit, search, payment, sortBy);
    }

    @Transactional(readOnly = true)
    @GetMapping("/shipping")
    public ResponseEntity<?> getShippingInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "payment", defaultValue = "ALL") String payment,
            @RequestParam(value = "sortBy", defaultValue = "NEWEST") String sortBy) {
        return getInvoicesByStatus(InvoiceStatus.SHIPPING, pageNo, limit, search, payment, sortBy);
    }

    @Transactional(readOnly = true)
    @GetMapping("/delivered")
    public ResponseEntity<?> getDeliveredInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "payment", defaultValue = "ALL") String payment,
            @RequestParam(value = "sortBy", defaultValue = "NEWEST") String sortBy) {
        return getInvoicesByStatus(InvoiceStatus.DELIVERED, pageNo, limit, search, payment, sortBy);
    }

    @Transactional(readOnly = true)
    @GetMapping("/cancelled")
    public ResponseEntity<?> getCancelledInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "payment", defaultValue = "ALL") String payment,
            @RequestParam(value = "sortBy", defaultValue = "NEWEST") String sortBy) {
        return getInvoicesByStatuses(List.of(InvoiceStatus.CANCELLED, InvoiceStatus.RETURNED), pageNo, limit, search, payment, sortBy);
    }

    @GetMapping("/returned")
    public ResponseEntity<?> getReturnedInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "payment", defaultValue = "ALL") String payment,
            @RequestParam(value = "sortBy", defaultValue = "NEWEST") String sortBy) {
        return getInvoicesByStatus(InvoiceStatus.RETURNED, pageNo, limit, search, payment, sortBy);
    }

    private ResponseEntity<?> getInvoicesByStatus(
            InvoiceStatus status,
            Optional<Integer> pageNo,
            Optional<Integer> limit,
            String search,
            String payment,
            String sortBy) {
        return getInvoicesByStatuses(List.of(status), pageNo, limit, search, payment, sortBy);
    }

    private ResponseEntity<?> getInvoicesByStatuses(
            List<InvoiceStatus> statuses,
            Optional<Integer> pageNo,
            Optional<Integer> limit,
            String search,
            String payment,
            String sortBy) {
        int pageNum = pageNo.orElse(1);
        if (pageNum < 1) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse("Số trang không hợp lệ."));
        }
        int pageSize = Math.min(Math.max(limit.orElse(10), 1), MAX_PAGE_SIZE);
        String kw = search == null ? "" : search.trim();
        String normPayment = payment == null ? "ALL" : payment.trim().toUpperCase();
        String normSort = sortBy == null ? "NEWEST" : sortBy.trim().toUpperCase();

        boolean hasFilter = !kw.isEmpty() || !"ALL".equals(normPayment);
        boolean hasComputedSort = "TOTAL_DESC".equals(normSort) || "TOTAL_ASC".equals(normSort);

        Sort sort = "OLDEST".equals(normSort)
                ? Sort.by(Sort.Order.asc("id"))
                : Sort.by(Sort.Order.desc("id"));
        Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);

        Page<Invoice> page;
        if (hasFilter || hasComputedSort) {
            Page<Invoice> allInStatus = statuses.size() == 1
                    ? invoiceDAO.findByStatus(statuses.get(0), PageRequest.of(0, 50000, sort))
                    : invoiceDAO.findByStatusIn(statuses, PageRequest.of(0, 50000, sort));
            List<Invoice> filtered = new ArrayList<>(allInStatus.getContent().stream()
                    .filter(inv -> {
                        if (!"ALL".equals(normPayment)) {
                            String pm = inv.getPrimaryPaymentMethod() == null
                                    ? "COD"
                                    : inv.getPrimaryPaymentMethod().trim().toUpperCase();
                            boolean isCod = "COD".equals(pm) || "TIỀN MẶT".equals(pm) || "CASH".equals(pm);
                            if ("COD".equals(normPayment) && !isCod) return false;
                            if ("ONLINE".equals(normPayment) && isCod) return false;
                        }
                        if (!kw.isEmpty()) {
                            String code = inv.getId() != null ? String.format("#INV-%05d", inv.getId()) : "";
                            String idStr = inv.getId() != null ? String.valueOf(inv.getId()) : "";
                            String userName = inv.getUser() != null ? inv.getUser().getFullname() : null;
                            String reason = inv.getCancelReason() != null ? inv.getCancelReason().getReason() : null;
                            return VietnameseSearchUtil.matchesAny(
                                    kw,
                                    idStr,
                                    "#" + idStr,
                                    code,
                                    inv.getRecipientName(),
                                    userName,
                                    inv.getRecipientPhone(),
                                    inv.getAddress(),
                                    reason);
                        }
                        return true;
                    })
                    .toList());
            if ("TOTAL_DESC".equals(normSort)) {
                filtered.sort(Comparator.comparing(
                        inv -> inv.getTotalAmount() != null ? inv.getTotalAmount() : BigDecimal.ZERO,
                        Comparator.reverseOrder()));
            } else if ("TOTAL_ASC".equals(normSort)) {
                filtered.sort(Comparator.comparing(
                        inv -> inv.getTotalAmount() != null ? inv.getTotalAmount() : BigDecimal.ZERO));
            }
            page = VietnameseSearchUtil.toPage(filtered, pageable);
        } else {
            page = statuses.size() == 1
                    ? invoiceDAO.findByStatus(statuses.get(0), pageable)
                    : invoiceDAO.findByStatusIn(statuses, pageable);
        }

        List<InvoiceListDTO> dtoList = page.getContent().stream()
                .map(this::convertToListDTO)
                .collect(Collectors.toList());

        ResponseDTO<InvoiceListDTO> responseDTO = new ResponseDTO<>();
        responseDTO.setData(dtoList);
        responseDTO.setTotalItems(page.getTotalElements());
        responseDTO.setTotalPages(page.getTotalPages());

        return ResponseEntity.ok(responseDTO);
    }

    private InvoiceListDTO convertToListDTO(Invoice invoice) {
        InvoiceListDTO dto = new InvoiceListDTO();
        dto.setInvoiceId("#" + invoice.getId());
        dto.setOrderDate(invoice.getOrderDate());
        dto.setAddress(invoice.getAddress());
        dto.setRecipientName(invoice.getRecipientName());
        dto.setRecipientPhone(invoice.getRecipientPhone());
        dto.setSubtotal(invoice.getSubtotal());
        dto.setDiscountAmount(invoice.getDiscountAmount());
        dto.setShippingFee(invoice.getShippingFee());
        dto.setTotalAmount(invoice.getTotalAmount());
        dto.setPaymentMethod(invoice.getPrimaryPaymentMethod());
        dto.setPaymentStatus(invoice.getPrimaryPaymentStatus());
        dto.setPaidAt(invoice.getPaidAt());
        dto.setStatus(invoice.getStatus().toString());
        dto.setCustomerName(invoice.getRecipientName() != null && !invoice.getRecipientName().isEmpty()
                ? invoice.getRecipientName()
                : (invoice.getUser() != null ? invoice.getUser().getFullname() : null));
        dto.setCancelReason(invoice.getCancelReason() != null ? invoice.getCancelReason().getReason() : null);
        return dto;
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> updateInvoiceStatus(
            @PathVariable Integer id,
            @RequestBody UpdateStatusRequest request,
            HttpServletRequest httpRequest) {
        String currentUserId = getAuthenticatedUserId();
        if (currentUserId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }

        Optional<Invoice> beforeOpt = invoiceDAO.findById(id);
        String oldStatus = beforeOpt.map(i -> i.getStatus() != null ? i.getStatus().name() : "UNKNOWN").orElse("UNKNOWN");
        String customerLabel = beforeOpt.map(i -> i.getRecipientName() != null ? i.getRecipientName() : "").orElse("");

        orderCheckoutService.updateInvoiceStatus(id, request, currentUserId, isStaffOrAdmin());
        catalogCacheService.evict();
        UserActionType actionType = request != null && request.getStatus() == InvoiceStatus.CANCELLED
                ? UserActionType.CANCEL_ORDER
                : UserActionType.UPDATE_ORDER_STATUS;
        String statusLabel = request != null && request.getStatus() != null
                ? request.getStatus().name()
                : "UNKNOWN";
        List<String> meta = new ArrayList<>();
        if (!customerLabel.isBlank()) {
            meta.add(AuditLogBuilder.kv("Khách hàng", customerLabel));
        }
        if (request != null && request.getNote() != null && !request.getNote().trim().isEmpty()) {
            meta.add(AuditLogBuilder.kv("Ghi chú", request.getNote().trim()));
        }
        AuditLogBuilder.logSafely(
                userHistoryService,
                currentUserId,
                httpRequest,
                actionType,
                String.format("%s đơn hàng #%d (%s -> %s)",
                        actionType == UserActionType.CANCEL_ORDER ? "Hủy" : "Cập nhật trạng thái",
                        id, oldStatus, statusLabel),
                "Quản lý đơn hàng",
                actionType == UserActionType.CANCEL_ORDER ? "Hủy đơn hàng" : "Cập nhật trạng thái",
                "Đơn hàng #" + id,
                meta,
                List.of(AuditLogBuilder.diff("Trạng thái đơn", oldStatus, statusLabel)),
                1);
        return ResponseEntity.ok(new MessageResponse("Cập nhật trạng thái hóa đơn thành công."));
    }

    private String getAuthenticatedUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return null;
        }
        return auth.getName();
    }

    private boolean isStaffOrAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null) {
            return false;
        }
        return auth.getAuthorities().stream().anyMatch(a -> {
            String role = a.getAuthority();
            return "ROLE_ADMIN".equals(role)
                    || "ROLE_MANAGER".equals(role)
                    || "ROLE_STAFF".equals(role);
        });
    }
}
