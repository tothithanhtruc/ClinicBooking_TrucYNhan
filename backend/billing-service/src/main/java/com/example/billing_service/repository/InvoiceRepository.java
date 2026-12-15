package com.example.billing_service.repository;

import com.example.billing_service.entity.Invoice;
import com.example.billing_service.entity.InvoiceStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    @EntityGraph(attributePaths = "details")
    List<Invoice> findAllByOrderByIssuedAtDescIdDesc();

    @Override
    @EntityGraph(attributePaths = "details")
    Optional<Invoice> findById(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Invoice i WHERE i.id = :id")
    Optional<Invoice> findByIdForUpdate(@Param("id") Long id);

    @EntityGraph(attributePaths = "details")
    List<Invoice> findByPatientIdOrderByIssuedAtDescIdDesc(Long patientId);

    @EntityGraph(attributePaths = "details")
    List<Invoice> findByAppointmentIdOrderByIssuedAtDescIdDesc(Long appointmentId);

    @EntityGraph(attributePaths = "details")
    List<Invoice> findByStatusOrderByIssuedAtDescIdDesc(InvoiceStatus status);

    boolean existsByInvoiceCodeIgnoreCase(String invoiceCode);
}
