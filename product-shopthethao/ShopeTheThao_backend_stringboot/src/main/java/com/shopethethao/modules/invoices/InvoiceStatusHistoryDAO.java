package com.shopethethao.modules.invoices;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface InvoiceStatusHistoryDAO extends JpaRepository<InvoiceStatusHistory, Long> {
    List<InvoiceStatusHistory> findByInvoiceIdOrderByChangedAtAsc(Integer invoiceId);
}
