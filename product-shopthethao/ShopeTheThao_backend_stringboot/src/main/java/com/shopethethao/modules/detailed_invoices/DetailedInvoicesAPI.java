package com.shopethethao.modules.detailed_invoices;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.utils.VietnameseSearchUtil;

@RestController
@RequestMapping("/api/detailedInvoices")
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
public class DetailedInvoicesAPI {

    private static final int MAX_GET_ALL_LIMIT = 500;

    @Autowired
    private DetailedInvoicesDAO detailedInvoicesDAO;

    @GetMapping("/get/all")
    public ResponseEntity<List<DetailedInvoices>> findAll() {
        List<DetailedInvoices> detailedInvoices = detailedInvoicesDAO
                .findAll(PageRequest.of(0, MAX_GET_ALL_LIMIT, Sort.by(Sort.Order.desc("id"))))
                .getContent();
        return ResponseEntity.ok(detailedInvoices);
    }

    @Transactional(readOnly = true)
    @GetMapping
    public ResponseEntity<?> findAll(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "payment", defaultValue = "ALL") String payment,
            @RequestParam(value = "status", defaultValue = "ALL") String status,
            @RequestParam(value = "sortBy", defaultValue = "NEWEST") String sortBy) {
        try {
            if (pageNo.isPresent() && pageNo.get() < 1) {
                return new ResponseEntity<>("Không tìm thấy trang", HttpStatus.NOT_FOUND);
            }

            int pageNum = Math.max(1, pageNo.orElse(1));
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);
            String kw = search == null ? "" : search.trim();
            String normPayment = payment == null ? "ALL" : payment.trim().toUpperCase();
            String normStatus = status == null ? "ALL" : status.trim().toUpperCase();
            String normSort = sortBy == null ? "NEWEST" : sortBy.trim().toUpperCase();

            boolean hasFilter = !kw.isEmpty() || !"ALL".equals(normPayment) || !"ALL".equals(normStatus);
            boolean hasComputedSort = "TOTAL_DESC".equals(normSort)
                    || "TOTAL_ASC".equals(normSort)
                    || "QTY_DESC".equals(normSort);

            Sort sort = Sort.by(Sort.Order.desc("id"));
            Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);
            Page<DetailedInvoices> page;

            if (hasFilter || hasComputedSort) {
                List<DetailedInvoices> filtered = new ArrayList<>(detailedInvoicesDAO.findAll(sort).stream()
                        .filter(d -> {
                            if (!"ALL".equals(normPayment)) {
                                String pm = d.getPaymentMethod() == null ? "COD" : d.getPaymentMethod().trim().toUpperCase();
                                boolean isCod = "COD".equals(pm) || "TIỀN MẶT".equals(pm) || "CASH".equals(pm);
                                if ("COD".equals(normPayment) && !isCod) return false;
                                if ("ONLINE".equals(normPayment) && isCod) return false;
                            }
                            if (!"ALL".equals(normStatus)) {
                                String st = d.resolveOrderStatus() == null ? "" : d.resolveOrderStatus().toUpperCase();
                                if (!normStatus.equals(st)) return false;
                            }
                            if (!kw.isEmpty()) {
                                Integer invId = d.resolveInvoiceId();
                                String invCode = invId != null ? String.format("INV-%05d", invId) : "";
                                String catName = d.getProduct() != null && d.getProduct().getCategorie() != null
                                        ? d.getProduct().getCategorie().getName()
                                        : null;
                                return VietnameseSearchUtil.matchesAny(
                                        kw,
                                        d.getProductName(),
                                        d.getProduct() != null ? d.getProduct().getName() : null,
                                        d.getSku(),
                                        d.getSizeName(),
                                        d.getColorName(),
                                        catName,
                                        d.resolveCustomerName(),
                                        d.resolveCustomerPhone(),
                                        d.getId() != null ? String.valueOf(d.getId()) : null,
                                        invId != null ? String.valueOf(invId) : null,
                                        invCode);
                            }
                            return true;
                        })
                        .toList());

                if ("TOTAL_DESC".equals(normSort)) {
                    filtered.sort(Comparator.comparing(
                            d -> d.getLineTotal() != null ? d.getLineTotal() : BigDecimal.ZERO,
                            Comparator.reverseOrder()));
                } else if ("TOTAL_ASC".equals(normSort)) {
                    filtered.sort(Comparator.comparing(
                            d -> d.getLineTotal() != null ? d.getLineTotal() : BigDecimal.ZERO));
                } else if ("QTY_DESC".equals(normSort)) {
                    filtered.sort(Comparator.comparingInt(DetailedInvoices::getQuantity).reversed());
                }
                page = VietnameseSearchUtil.toPage(filtered, pageable);
            } else {
                page = detailedInvoicesDAO.findAll(pageable);
            }

            ResponseDTO<DetailedInvoices> responseDTO = new ResponseDTO<>();
            responseDTO.setData(page.getContent());
            responseDTO.setTotalItems(page.getTotalElements());
            responseDTO.setTotalPages(page.getTotalPages());

            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            return new ResponseEntity<>("Lỗi máy chủ, vui lòng thử lại sau!", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // API lấy chi tiết hóa đơn theo ID
    @GetMapping("/{id}")
    public ResponseEntity<DetailedInvoices> findById(@PathVariable Integer id) {
        Optional<DetailedInvoices> detailedInvoice = detailedInvoicesDAO.findById(id);

        if (detailedInvoice.isPresent()) {
            return ResponseEntity.ok(detailedInvoice.get());
        } else {
            return ResponseEntity.notFound().build();
        }
    }

}
