package com.shopethethao.modules.payments;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PaymentDAO extends JpaRepository<Payment, Long> {
    List<Payment> findByInvoice_IdOrderByIdDesc(Integer invoiceId);
}
