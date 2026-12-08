package com.example.clinic_service.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

public class WorkScheduleRequest {

    @NotNull(message = "Vui lòng chọn bác sĩ")
    private Long doctorId;

    @NotNull(message = "Vui lòng chọn ngày làm việc")
    private LocalDate workDate;

    @NotNull(message = "Vui lòng nhập giờ bắt đầu")
    private LocalTime startTime;

    @NotNull(message = "Vui lòng nhập giờ kết thúc")
    private LocalTime endTime;

    @Min(value = 5, message = "Thời lượng mỗi slot tối thiểu 5 phút")
    @Max(value = 480, message = "Thời lượng mỗi slot tối đa 480 phút")
    private Integer slotDurationMinutes = 30;

    @Min(value = 1, message = "Số lượt đặt tối đa phải ít nhất là 1")
    private Integer maxBookings = 1;

    @Size(max = 20, message = "Trạng thái tối đa 20 ký tự")
    private String status = "AVAILABLE";

    public Long getDoctorId() {
        return doctorId;
    }

    public void setDoctorId(Long doctorId) {
        this.doctorId = doctorId;
    }

    public LocalDate getWorkDate() {
        return workDate;
    }

    public void setWorkDate(LocalDate workDate) {
        this.workDate = workDate;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalTime startTime) {
        this.startTime = startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalTime endTime) {
        this.endTime = endTime;
    }

    public Integer getSlotDurationMinutes() {
        return slotDurationMinutes;
    }

    public void setSlotDurationMinutes(Integer slotDurationMinutes) {
        this.slotDurationMinutes = slotDurationMinutes;
    }

    public Integer getMaxBookings() {
        return maxBookings;
    }

    public void setMaxBookings(Integer maxBookings) {
        this.maxBookings = maxBookings;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
