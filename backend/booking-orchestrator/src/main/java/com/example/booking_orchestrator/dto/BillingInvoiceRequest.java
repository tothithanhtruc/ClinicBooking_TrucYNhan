package com.example.booking_orchestrator.dto;

import java.math.BigDecimal;

public class BillingInvoiceRequest {

    private String invoiceCode;
    private Long patientId;
    private Long appointmentId;
    private boolean includeConsultationFee = true;
    private BigDecimal discountAmount = BigDecimal.ZERO;

    public String getInvoiceCode() { return invoiceCode; }
    public void setInvoiceCode(String invoiceCode) { this.invoiceCode = invoiceCode; }

    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }

    public Long getAppointmentId() { return appointmentId; }
    public void setAppointmentId(Long appointmentId) { this.appointmentId = appointmentId; }

    public boolean isIncludeConsultationFee() { return includeConsultationFee; }
    public void setIncludeConsultationFee(boolean includeConsultationFee) { this.includeConsultationFee = includeConsultationFee; }

    public BigDecimal getDiscountAmount() { return discountAmount; }
    public void setDiscountAmount(BigDecimal discountAmount) { this.discountAmount = discountAmount; }
}
