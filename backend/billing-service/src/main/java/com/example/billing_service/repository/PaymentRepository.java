package com.example.billing_service.repository;

import com.example.billing_service.entity.Payment;
import com.example.billing_service.entity.PaymentStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    @EntityGraph(attributePaths = "invoice")
    List<Payment> findAllByOrderByCreatedAtDescIdDesc();

    @EntityGraph(attributePaths = "invoice")
    List<Payment> findByInvoiceIdOrderByCreatedAtDescIdDesc(Long invoiceId);

    @EntityGraph(attributePaths = "invoice")
    List<Payment> findByPaymentStatusOrderByCreatedAtDescIdDesc(PaymentStatus paymentStatus);

    boolean existsByTransactionReferenceIgnoreCase(String transactionReference);

    boolean existsByPaymentCodeIgnoreCase(String paymentCode);
}
