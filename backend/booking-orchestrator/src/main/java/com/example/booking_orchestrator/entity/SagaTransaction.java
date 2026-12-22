package com.example.booking_orchestrator.entity;

import com.example.booking_orchestrator.enums.SagaStatus;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "saga_transactions",
        indexes = {
                @Index(name = "idx_saga_code", columnList = "saga_code", unique = true),
                @Index(name = "idx_saga_idempotency_key", columnList = "idempotency_key", unique = true),
                @Index(name = "idx_saga_patient_status", columnList = "patient_id, current_status")
        }
)
public class SagaTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "saga_code", nullable = false, unique = true, length = 50)
    private String sagaCode;

    @Column(name = "idempotency_key", unique = true, length = 100)
    private String idempotencyKey;

    @Column(name = "patient_id", nullable = false)
    private Long patientId;

    @Column(name = "doctor_id")
    private Long doctorId;

    @Column(name = "appointment_id")
    private Long appointmentId;

    @Column(name = "invoice_id")
    private Long invoiceId;

    @Column(name = "payment_id")
    private Long paymentId;

    @Enumerated(EnumType.STRING)
    @Column(name = "current_status", nullable = false, length = 30, columnDefinition = "varchar(30)")
    private SagaStatus currentStatus;

    @Column(name = "failure_reason", columnDefinition = "TEXT")
    private String failureReason;

    @Column(name = "compensation_details", columnDefinition = "TEXT")
    private String compensationDetails;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.currentStatus == null) {
            this.currentStatus = SagaStatus.STARTED;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public SagaTransaction() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getSagaCode() { return sagaCode; }
    public void setSagaCode(String sagaCode) { this.sagaCode = sagaCode; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }

    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }

    public Long getDoctorId() { return doctorId; }
    public void setDoctorId(Long doctorId) { this.doctorId = doctorId; }

    public Long getAppointmentId() { return appointmentId; }
    public void setAppointmentId(Long appointmentId) { this.appointmentId = appointmentId; }

    public Long getInvoiceId() { return invoiceId; }
    public void setInvoiceId(Long invoiceId) { this.invoiceId = invoiceId; }

    public Long getPaymentId() { return paymentId; }
    public void setPaymentId(Long paymentId) { this.paymentId = paymentId; }

    public SagaStatus getCurrentStatus() { return currentStatus; }
    public void setCurrentStatus(SagaStatus currentStatus) { this.currentStatus = currentStatus; }

    public String getFailureReason() { return failureReason; }
    public void setFailureReason(String failureReason) { this.failureReason = failureReason; }

    public String getCompensationDetails() { return compensationDetails; }
    public void setCompensationDetails(String compensationDetails) { this.compensationDetails = compensationDetails; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
