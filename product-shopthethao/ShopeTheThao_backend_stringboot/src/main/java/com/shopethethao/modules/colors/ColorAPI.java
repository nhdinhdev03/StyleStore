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

@RestController
@RequestMapping("/api/colors")
public class ColorAPI {

    @Autowired
    private ColorDAO colorDAO;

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
        return ResponseEntity.status(HttpStatus.CREATED).body(colorDAO.save(fresh));
    }

    @DeleteMapping("/{id}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> delete(@PathVariable Integer id) {
        if (!colorDAO.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        colorDAO.deleteById(id);
        return ResponseEntity.ok("Đã xóa màu sắc.");
    }
}
