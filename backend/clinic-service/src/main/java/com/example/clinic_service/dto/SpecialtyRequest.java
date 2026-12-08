package com.example.clinic_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class SpecialtyRequest {

    @NotBlank(message = "Mã chuyên khoa không được để trống")
    @Size(max = 30, message = "Mã chuyên khoa tối đa 30 ký tự")
    private String code;

    @NotBlank(message = "Tên chuyên khoa không được để trống")
    @Size(max = 120, message = "Tên chuyên khoa tối đa 120 ký tự")
    private String name;

    private String description;

    @Size(max = 255, message = "URL icon tối đa 255 ký tự")
    private String iconUrl;

    @Size(max = 20, message = "Trạng thái tối đa 20 ký tự")
    private String status = "ACTIVE";

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getIconUrl() {
        return iconUrl;
    }

    public void setIconUrl(String iconUrl) {
        this.iconUrl = iconUrl;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
