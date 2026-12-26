package com.shopethethao.modules.verification;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.utils.VietnameseSearchUtil;

@RestController
@RequestMapping("/api/verifications")
@PreAuthorize("hasRole('ADMIN')")
public class VerificationsAPI {

    private static final int MAX_GET_ALL_LIMIT = 500;

    @Autowired
    VerificationsDAO verificationsDAO;

    @GetMapping("/get/all")
    public ResponseEntity<List<Verifications>> findAll() {
        List<Verifications> distinctives = verificationsDAO
                .findAll(PageRequest.of(0, MAX_GET_ALL_LIMIT, Sort.by(Sort.Order.desc("id"))))
                .getContent();
        return ResponseEntity.ok(distinctives);
    }

    @GetMapping
    public ResponseEntity<?> findAll(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "status", defaultValue = "all") String status,
            @RequestParam(value = "fromDate", required = false) String fromDate,
            @RequestParam(value = "toDate", required = false) String toDate,
            @RequestParam(value = "sortBy", defaultValue = "NEWEST") String sortBy) {
        try {
            if (pageNo.isPresent() && pageNo.get() < 1) {
                return new ResponseEntity<>("Trang không tồn tại", HttpStatus.NOT_FOUND);
            }

            int pageNum = Math.max(1, pageNo.orElse(1));
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);
            String kw = search == null ? "" : search.trim();
            String normStatus = status == null ? "all" : status.trim().toLowerCase();
            String normSort = sortBy == null ? "NEWEST" : sortBy.trim().toUpperCase();

            LocalDateTime fromDt = parseDateBound(fromDate, false);
            LocalDateTime toDt = parseDateBound(toDate, true);
            boolean hasCustomQuery = !kw.isEmpty()
                    || !"all".equals(normStatus)
                    || fromDt != null
                    || toDt != null
                    || !"NEWEST".equals(normSort);

            Sort sort = "OLDEST".equals(normSort)
                    ? Sort.by(Sort.Order.asc("id"))
                    : Sort.by(Sort.Order.desc("id"));
            Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);
            Page<Verifications> page;

            if (hasCustomQuery) {
                List<Verifications> filtered = new ArrayList<>(verificationsDAO.findAll(sort).stream()
                        .filter(item -> {
                            var acc = item.getAccount();
                            if ("verified".equals(normStatus) && (acc == null || !Boolean.TRUE.equals(acc.getVerified()))) {
                                return false;
                            }
                            if ("unverified".equals(normStatus) && (acc != null && Boolean.TRUE.equals(acc.getVerified()))) {
                                return false;
                            }
                            if ("blocked".equals(normStatus) && (acc == null || !Integer.valueOf(0).equals(acc.getStatus()))) {
                                return false;
                            }
                            if (fromDt != null && (item.getCreatedAt() == null || item.getCreatedAt().isBefore(fromDt))) {
                                return false;
                            }
                            if (toDt != null && (item.getCreatedAt() == null || item.getCreatedAt().isAfter(toDt))) {
                                return false;
                            }
                            if (!kw.isEmpty()) {
                                return VietnameseSearchUtil.matchesAny(
                                        kw,
                                        item.getId() != null ? String.valueOf(item.getId()) : null,
                                        item.getAccountId(),
                                        item.getPurpose(),
                                        acc != null ? acc.getFullname() : null,
                                        acc != null ? acc.getEmail() : null,
                                        acc != null ? acc.getPhone() : null,
                                        acc != null ? acc.getId() : null);
                            }
                            return true;
                        })
                        .toList());

                if ("ATTEMPTS_DESC".equals(normSort)) {
                    filtered.sort(Comparator
                            .comparing((Verifications v) -> v.getAttemptCount() != null ? v.getAttemptCount() : 0)
                            .reversed()
                            .thenComparing(v -> v.getId() != null ? v.getId() : 0L, Comparator.reverseOrder()));
                }
                page = VietnameseSearchUtil.toPage(filtered, pageable);
            } else {
                page = verificationsDAO.findAll(pageable);
            }

            ResponseDTO<Verifications> responseDTO = new ResponseDTO<>();
            responseDTO.setData(page.getContent());
            responseDTO.setTotalItems(page.getTotalElements());
            responseDTO.setTotalPages(page.getTotalPages());
            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            return new ResponseEntity<>("Server error, vui lòng thử lại sau!", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private LocalDateTime parseDateBound(String raw, boolean endOfDay) {
        if (raw == null || raw.isBlank()) return null;
        try {
            LocalDate d = LocalDate.parse(raw.trim());
            return endOfDay ? d.atTime(LocalTime.MAX) : d.atStartOfDay();
        } catch (Exception ignored) {
            return null;
        }
    }
}
