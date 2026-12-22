package com.example.booking_orchestrator.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public class BookingRequest {

    @NotNull(message = "Vui lòng chọn bệnh nhân (patientId)")
    private Long patientId;

    @NotNull(message = "Vui lòng chọn bác sĩ (doctorId)")
    private Long doctorId;

    @NotNull(message = "Vui lòng chọn ngày khám (appointmentDate)")
    private LocalDate appointmentDate;

    @NotNull(message = "Vui lòng chọn giờ bắt đầu (startTime)")
    private LocalTime startTime;

    @NotNull(message = "Vui lòng chọn giờ kết thúc (endTime)")
    private LocalTime endTime;

    @Size(max = 1000, message = "Lý do khám tối đa 1000 ký tự")
    private String reason;

    @Size(max = 50, message = "Mã hóa đơn tối đa 50 ký tự")
    private String invoiceCode;

    @DecimalMin(value = "0.0", message = "Số tiền giảm giá không được âm")
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @NotBlank(message = "Vui lòng chọn phương thức thanh toán (paymentMethod)")
    @Size(max = 30, message = "Phương thức thanh toán tối đa 30 ký tự")
    private String paymentMethod;

    @DecimalMin(value = "0.01", message = "Số tiền thanh toán phải lớn hơn 0")
    private BigDecimal paymentAmount;

    @NotBlank(message = "Vui lòng cung cấp trạng thái kết quả thanh toán (SUCCESS, FAILED hoặc PENDING)")
    @Size(max = 20, message = "Trạng thái thanh toán tối đa 20 ký tự")
    private String paymentStatus;

    @Size(max = 100, message = "Mã tham chiếu giao dịch tối đa 100 ký tự")
    private String transactionReference;

    @Size(max = 100, message = "Khóa chống gửi trùng (idempotencyKey) tối đa 100 ký tự")
    private String idempotencyKey;

    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }

    public Long getDoctorId() { return doctorId; }
    public void setDoctorId(Long doctorId) { this.doctorId = doctorId; }

    public LocalDate getAppointmentDate() { return appointmentDate; }
    public void setAppointmentDate(LocalDate appointmentDate) { this.appointmentDate = appointmentDate; }

    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime startTime) { this.startTime = startTime; }

    public LocalTime getEndTime() { return endTime; }
    public void setEndTime(LocalTime endTime) { this.endTime = endTime; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getInvoiceCode() { return invoiceCode; }
    public void setInvoiceCode(String invoiceCode) { this.invoiceCode = invoiceCode; }

    public BigDecimal getDiscountAmount() { return discountAmount; }
    public void setDiscountAmount(BigDecimal discountAmount) { this.discountAmount = discountAmount; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public BigDecimal getPaymentAmount() { return paymentAmount; }
    public void setPaymentAmount(BigDecimal paymentAmount) { this.paymentAmount = paymentAmount; }

    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }

    public String getTransactionReference() { return transactionReference; }
    public void setTransactionReference(String transactionReference) { this.transactionReference = transactionReference; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
}
