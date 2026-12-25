package com.shopethethao.modules.detailed_invoices;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface DetailedInvoicesDAO extends JpaRepository<DetailedInvoices, Integer> {
    List<DetailedInvoices> findAll();

    List<DetailedInvoices> findByInvoiceId(Integer id);

    @Query("""
            SELECT v.product.id, SUM(d.quantity)
            FROM DetailedInvoices d
            JOIN d.variant v
            JOIN d.invoice i
            WHERE i.status <> com.shopethethao.modules.invoices.InvoiceStatus.CANCELLED
              AND i.status <> com.shopethethao.modules.invoices.InvoiceStatus.RETURNED
            GROUP BY v.product.id
            """)
    List<Object[]> aggregateSoldQuantityByProduct();
}
