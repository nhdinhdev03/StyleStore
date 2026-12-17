package com.shopethethao.modules.product_Attribute_Mappings;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.modules.product_Attributes.ProductAttributes;
import com.shopethethao.modules.product_Attributes.ProductAttributesDAO;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.products.ProductsDAO;

@RestController
@RequestMapping("/api/productattributemappings")
public class ProductAttributeMappingsAPI {

    @Autowired
    private ProductAttributeMappingsDAO productAttributeMappingsDAO;

    @Autowired
    private ProductsDAO productsDAO;

    @Autowired
    private ProductAttributesDAO productAttributesDAO;

    @GetMapping("get/all")
    public ResponseEntity<List<ProductAttributeMappings>> getAllMappings() {
        return ResponseEntity.ok(productAttributeMappingsDAO.findAll());
    }

    @PostMapping("/add")
    public ResponseEntity<ProductAttributeMappings> addMapping(@RequestBody Map<String, Object> payload) {
        Integer productId = payload.get("productId") != null
                ? Integer.valueOf(String.valueOf(payload.get("productId")))
                : (payload.get("product") instanceof Map<?, ?> pm && pm.get("id") != null
                        ? Integer.valueOf(String.valueOf(pm.get("id")))
                        : null);
        Integer attributeId = payload.get("attributeId") != null
                ? Integer.valueOf(String.valueOf(payload.get("attributeId")))
                : (payload.get("attribute") instanceof Map<?, ?> am && am.get("id") != null
                        ? Integer.valueOf(String.valueOf(am.get("id")))
                        : null);
        String val = payload.get("value") != null ? String.valueOf(payload.get("value")).trim() : "Tiêu chuẩn";
        if (val.isEmpty()) val = "Tiêu chuẩn";

        Product product = productsDAO.findById(productId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy sản phẩm #" + productId));
        ProductAttributes attr = productAttributesDAO.findById(attributeId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy thuộc tính #" + attributeId));

        ProductAttributeMappings mapping = new ProductAttributeMappings();
        mapping.setId(new ProductAttributeMappingsPK(product.getId(), attr.getId()));
        mapping.setProduct(product);
        mapping.setAttribute(attr);
        mapping.setValue(val);

        return ResponseEntity.ok(productAttributeMappingsDAO.save(mapping));
    }

    @DeleteMapping("/delete")
    public ResponseEntity<Void> deleteMapping(@RequestParam Integer productId, @RequestParam Integer attributeId) {
        productAttributeMappingsDAO.deleteByProductIdAndAttributeId(productId, attributeId);
        return ResponseEntity.ok().build();
    }
}
