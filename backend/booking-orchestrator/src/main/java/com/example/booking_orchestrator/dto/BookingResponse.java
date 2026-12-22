package com.example.booking_orchestrator.dto;

import com.example.booking_orchestrator.enums.SagaStatus;

import java.time.LocalDateTime;

public class BookingResponse {

    private Long sagaId;
    private String sagaCode;
    private SagaStatus sagaStatus;
    private boolean idempotentReplay;
    private String message;

    private Long patientId;
    private Long doctorId;
    private Long appointmentId;
    private Long invoiceId;
    private Long paymentId;

    private ClinicAppointmentResponse appointment;
    private BillingInvoiceResponse invoice;
    private BillingPaymentResponse payment;

    private String failureReason;
    private String compensationDetails;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public Long getSagaId() { return sagaId; }
    public void setSagaId(Long sagaId) { this.sagaId = sagaId; }

    public String getSagaCode() { return sagaCode; }
    public void setSagaCode(String sagaCode) { this.sagaCode = sagaCode; }

    public SagaStatus getSagaStatus() { return sagaStatus; }
    public void setSagaStatus(SagaStatus sagaStatus) { this.sagaStatus = sagaStatus; }

    public boolean isIdempotentReplay() { return idempotentReplay; }
    public void setIdempotentReplay(boolean idempotentReplay) { this.idempotentReplay = idempotentReplay; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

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

    public ClinicAppointmentResponse getAppointment() { return appointment; }
    public void setAppointment(ClinicAppointmentResponse appointment) { this.appointment = appointment; }

    public BillingInvoiceResponse getInvoice() { return invoice; }
    public void setInvoice(BillingInvoiceResponse invoice) { this.invoice = invoice; }

    public BillingPaymentResponse getPayment() { return payment; }
    public void setPayment(BillingPaymentResponse payment) { this.payment = payment; }

    public String getFailureReason() { return failureReason; }
    public void setFailureReason(String failureReason) { this.failureReason = failureReason; }

    public String getCompensationDetails() { return compensationDetails; }
    public void setCompensationDetails(String compensationDetails) { this.compensationDetails = compensationDetails; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
