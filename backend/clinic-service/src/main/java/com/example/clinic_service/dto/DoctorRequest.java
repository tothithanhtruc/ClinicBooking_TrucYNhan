
package com.example.clinic_service.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public class DoctorRequest {

    private Long userId;

    @NotNull(message = "Vui lòng chọn chuyên khoa")
    private Long specialtyId;

    @NotBlank(message = "Họ tên bác sĩ không được để trống")
    @Size(max = 120, message = "Họ tên tối đa 120 ký tự")
    private String fullName;

    @NotBlank(message = "Email không được để trống")
    @Email(message = "Email không đúng định dạng")
    @Size(max = 150)
    private String email;

    @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
    private String phone;

    @Size(max = 150, message = "Bằng cấp/chức danh tối đa 150 ký tự")
    private String qualification;

    @Min(value = 0, message = "Số năm kinh nghiệm không hợp lệ")
    private Integer experienceYears = 0;

    @NotNull(message = "Vui lòng nhập phí khám")
    @DecimalMin(value = "0.0", message = "Phí khám không được âm")
    private BigDecimal consultationFee = BigDecimal.ZERO;

    @Size(max = 255, message = "URL ảnh đại diện tối đa 255 ký tự")
    private String avatarUrl;

    private String bio;

    @Size(max = 20, message = "Trạng thái tối đa 20 ký tự")
    private String status = "ACTIVE";

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Long getSpecialtyId() {
        return specialtyId;
    }

    public void setSpecialtyId(Long specialtyId) {
        this.specialtyId = specialtyId;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getQualification() {
        return qualification;
    }

    public void setQualification(String qualification) {
        this.qualification = qualification;
    }

    public Integer getExperienceYears() {
        return experienceYears;
    }

    public void setExperienceYears(Integer experienceYears) {
        this.experienceYears = experienceYears;
    }

    public BigDecimal getConsultationFee() {
        return consultationFee;
    }

    public void setConsultationFee(BigDecimal consultationFee) {
        this.consultationFee = consultationFee;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
