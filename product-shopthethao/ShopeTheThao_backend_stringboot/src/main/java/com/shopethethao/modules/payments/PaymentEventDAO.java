package com.shopethethao.modules.payments;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PaymentEventDAO extends JpaRepository<PaymentEvent, Long> {

    boolean existsByProviderAndProviderEventId(String provider, String providerEventId);

    List<PaymentEvent> findByPaymentIdOrderByCreatedAtDescIdDesc(Long paymentId);

    List<PaymentEvent> findByInvoiceIdOrderByCreatedAtDescIdDesc(Integer invoiceId);
}
