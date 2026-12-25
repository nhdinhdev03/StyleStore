package com.shopethethao.modules.receipt_Products;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import org.springframework.web.bind.annotation.GetMapping;



@RestController
@RequestMapping("/api/receiptproduct")
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
public class ReceiptProductAPI {

    @Autowired
    private ReceiptProductDAO receiptProductDAO;

    

  @GetMapping("/get/all")
    public ResponseEntity<List<ReceiptProduct>> findAll() {
        List<ReceiptProduct> stockReceipts = receiptProductDAO.findAll();
        return ResponseEntity.ok(stockReceipts);
    }

}
