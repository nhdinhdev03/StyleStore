package com.shopethethao.modules.colors;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/colors")
public class ColorAPI {

    @Autowired
    private ColorDAO colorDAO;

    @Autowired(required = false)
    private UserHistoryService userHistoryService;

    @Autowired(required = false)
    private HttpServletRequest httpRequest;

    private static final String AUDIT_PAGE = "Màu sắc sản phẩm";

    @GetMapping("/get/all")
    public ResponseEntity<List<Color>> findAll() {
        return ResponseEntity.ok(colorDAO.findAll(Sort.by(Sort.Order.asc("id"))));
    }

    @GetMapping
    public ResponseEntity<List<Color>> list() {
        return ResponseEntity.ok(colorDAO.findAll(Sort.by(Sort.Order.asc("id"))));
    }

    @PostMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> create(@RequestBody Color color) {
        if (color.getName() == null || color.getName().trim().isEmpty()) {
            return new ResponseEntity<>("Tên màu sắc không được để trống!", HttpStatus.BAD_REQUEST);
        }
        String cleanName = color.getName().trim();
        if (colorDAO.findByNameIgnoreCase(cleanName).isPresent()) {
            return new ResponseEntity<>("Màu sắc đã tồn tại!", HttpStatus.CONFLICT);
        }
        String hex = color.getHexCode() != null ? color.getHexCode().trim() : null;
        if (hex != null && !hex.isEmpty() && !hex.matches("^#[0-9A-Fa-f]{3}([0-9A-Fa-f]{3})?$")) {
            return new ResponseEntity<>("Mã màu hex không hợp lệ (ví dụ #111111).", HttpStatus.BAD_REQUEST);
        }
        Color fresh = new Color();
        fresh.setName(cleanName);
        fresh.setHexCode(hex != null && !hex.isEmpty() ? hex.toUpperCase() : null);
        Color saved = colorDAO.save(fresh);
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.CREATE_COLOR,
                "Thêm màu sắc mới #" + saved.getId() + ": " + saved.getName(),
                AUDIT_PAGE,
                "Thêm mới",
                "#" + saved.getId() + " — " + saved.getName(),
                List.of(AuditLogBuilder.kv("Mã Hex", saved.getHexCode())),
                null);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/{id}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> delete(@PathVariable Integer id) {
        Color existing = colorDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        colorDAO.deleteById(id);
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.DELETE_COLOR,
                "Xóa màu sắc #" + id + ": " + existing.getName(),
                AUDIT_PAGE,
                "Xóa vĩnh viễn",
                "#" + id + " — " + existing.getName(),
                List.of(AuditLogBuilder.kv("Mã Hex", existing.getHexCode())),
                null);
        return ResponseEntity.ok("Đã xóa màu sắc.");
    }
}
