package com.example.billing_service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public class InvoiceRequest {

    @Size(max = 50, message = "Mã hóa đơn tối đa 50 ký tự")
    private String invoiceCode;

    @NotNull(message = "patientId không được để trống")
    private Long patientId;

    private Long appointmentId;

    private Long prescriptionId;

    private boolean includeConsultationFee = false;

    @DecimalMin(value = "0.0", message = "Tiền giảm giá không được âm")
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Valid
    private List<InvoiceDetailRequest> items;

    public String getInvoiceCode() { return invoiceCode; }
    public void setInvoiceCode(String invoiceCode) { this.invoiceCode = invoiceCode; }

    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }

    public Long getAppointmentId() { return appointmentId; }
    public void setAppointmentId(Long appointmentId) { this.appointmentId = appointmentId; }

    public Long getPrescriptionId() { return prescriptionId; }
    public void setPrescriptionId(Long prescriptionId) { this.prescriptionId = prescriptionId; }

    public boolean isIncludeConsultationFee() { return includeConsultationFee; }
    public void setIncludeConsultationFee(boolean includeConsultationFee) { this.includeConsultationFee = includeConsultationFee; }

    public BigDecimal getDiscountAmount() { return discountAmount; }
    public void setDiscountAmount(BigDecimal discountAmount) { this.discountAmount = discountAmount; }

    public List<InvoiceDetailRequest> getItems() { return items; }
    public void setItems(List<InvoiceDetailRequest> items) { this.items = items; }
}
