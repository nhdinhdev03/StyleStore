package com.shopethethao.modules.invoices;

import java.util.List;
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
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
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
import com.shopethethao.service.UserHistoryService;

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

    @PostMapping
    public ResponseEntity<?> createInvoice(
            @Valid @RequestBody CreateInvoiceRequest request,
            @RequestHeader(value = "X-Idempotency-Key", required = false) String idempotencyKey,
            HttpServletRequest httpRequest) {
        String currentUserId = getAuthenticatedUserId();
        if (currentUserId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập để đặt hàng."));
        }
        InvoiceAllDTO created = orderCheckoutService.createOrderIdempotent(currentUserId, request, idempotencyKey);
        String orderNote = String.format(
                "Đặt đơn hàng mới #%d — Tổng tiền: %s₫ — Thanh toán: %s",
                created != null ? created.getId() : 0,
                created != null && created.getTotalAmount() != null ? created.getTotalAmount().toPlainString() : "0",
                created != null && created.getPaymentMethod() != null ? created.getPaymentMethod() : "COD");
        userHistoryService.logUserActionSafely(
                currentUserId,
                UserActionType.CREATE_ORDER,
                orderNote,
                httpRequest.getRemoteAddr(),
                httpRequest.getHeader("User-Agent"),
                1);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/my-orders")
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
    public ResponseEntity<List<Invoice>> findAll() {
        List<Invoice> invoices = invoiceDAO.findAll(Sort.by(Sort.Order.desc("id")));
        return ResponseEntity.ok(invoices);
    }

    @GetMapping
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

        ResponseDTO<Invoice> responseDTO = new ResponseDTO<>();
        responseDTO.setData(page.getContent());
        responseDTO.setTotalItems(page.getTotalElements());
        responseDTO.setTotalPages(page.getTotalPages());

        return ResponseEntity.ok(responseDTO);
    }

    @GetMapping("/get/{id}")
    public ResponseEntity<?> findById(@PathVariable Integer id) {
        Invoice invoice = invoiceDAO.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy hóa đơn với ID: " + id));

        String currentUserId = getAuthenticatedUserId();
        if (!isStaffOrAdmin() && (invoice.getUser() == null || !invoice.getUser().getId().equals(currentUserId))) {
            throw new AccessDeniedException("Bạn không có quyền xem đơn hàng này.");
        }

        List<DetailedInvoices> details = detailedInvoicesDAO.findByInvoiceId(invoice.getId());
        InvoiceAllDTO dto = orderCheckoutService.mapInvoiceToDetailDTO(invoice, details);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/pending")
    public ResponseEntity<?> getPendingInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit) {
        return getInvoicesByStatuses(List.of(InvoiceStatus.PENDING, InvoiceStatus.CONFIRMED), pageNo, limit);
    }

    @GetMapping("/confirmed")
    public ResponseEntity<?> getConfirmedInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit) {
        return getInvoicesByStatus(InvoiceStatus.CONFIRMED, pageNo, limit);
    }

    @GetMapping("/shipping")
    public ResponseEntity<?> getShippingInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit) {
        return getInvoicesByStatus(InvoiceStatus.SHIPPING, pageNo, limit);
    }

    @GetMapping("/delivered")
    public ResponseEntity<?> getDeliveredInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit) {
        return getInvoicesByStatus(InvoiceStatus.DELIVERED, pageNo, limit);
    }

    @GetMapping("/cancelled")
    public ResponseEntity<?> getCancelledInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit) {
        return getInvoicesByStatuses(List.of(InvoiceStatus.CANCELLED, InvoiceStatus.RETURNED), pageNo, limit);
    }

    @GetMapping("/returned")
    public ResponseEntity<?> getReturnedInvoices(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit) {
        return getInvoicesByStatus(InvoiceStatus.RETURNED, pageNo, limit);
    }

    private ResponseEntity<?> getInvoicesByStatus(
            InvoiceStatus status,
            Optional<Integer> pageNo,
            Optional<Integer> limit) {
        return getInvoicesByStatuses(List.of(status), pageNo, limit);
    }

    private ResponseEntity<?> getInvoicesByStatuses(
            List<InvoiceStatus> statuses,
            Optional<Integer> pageNo,
            Optional<Integer> limit) {
        int pageNum = pageNo.orElse(1);
        if (pageNum < 1) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse("Số trang không hợp lệ."));
        }
        int pageSize = Math.min(Math.max(limit.orElse(10), 1), MAX_PAGE_SIZE);
        Sort sort = Sort.by(Sort.Order.desc("id"));
        Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);

        Page<Invoice> page = statuses.size() == 1
                ? invoiceDAO.findByStatus(statuses.get(0), pageable)
                : invoiceDAO.findByStatusIn(statuses, pageable);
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
        dto.setStatus(invoice.getStatus().toString());
        dto.setCustomerName(invoice.getRecipientName() != null && !invoice.getRecipientName().isEmpty()
                ? invoice.getRecipientName()
                : (invoice.getUser() != null ? invoice.getUser().getFullname() : null));
        dto.setCancelReason(invoice.getCancelReason() != null ? invoice.getCancelReason().getReason() : null);
        return dto;
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateInvoiceStatus(
            @PathVariable Integer id,
            @RequestBody UpdateStatusRequest request,
            HttpServletRequest httpRequest) {
        String currentUserId = getAuthenticatedUserId();
        if (currentUserId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }

        orderCheckoutService.updateInvoiceStatus(id, request, currentUserId, isStaffOrAdmin());
        UserActionType actionType = request != null && request.getStatus() == InvoiceStatus.CANCELLED
                ? UserActionType.CANCEL_ORDER
                : UserActionType.UPDATE_ORDER_STATUS;
        String statusLabel = request != null && request.getStatus() != null
                ? request.getStatus().name()
                : "UNKNOWN";
        userHistoryService.logUserActionSafely(
                currentUserId,
                actionType,
                String.format("Cập nhật đơn hàng #%d sang trạng thái %s", id, statusLabel),
                httpRequest.getRemoteAddr(),
                httpRequest.getHeader("User-Agent"),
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
                    || "ROLE_STAFF".equals(role)
                    || "ROLE_SUPPLIER".equals(role);
        });
    }
}
