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
    public ResponseEntity<?> create(@RequestBody Color color) {
        if (color.getName() == null || color.getName().trim().isEmpty()) {
            return new ResponseEntity<>("Tên màu sắc không được để trống!", HttpStatus.BAD_REQUEST);
        }
        color.setName(color.getName().trim());
        if (colorDAO.findByNameIgnoreCase(color.getName()).isPresent()) {
            return new ResponseEntity<>("Màu sắc đã tồn tại!", HttpStatus.CONFLICT);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(colorDAO.save(color));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Integer id) {
        if (!colorDAO.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        colorDAO.deleteById(id);
        return ResponseEntity.ok("Đã xóa màu sắc.");
    }
}
