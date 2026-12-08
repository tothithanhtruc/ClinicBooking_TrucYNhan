package com.example.medical_record_service.dto;

import jakarta.validation.constraints.NotBlank;

public record DiagnosisRequest(

    String code,

    @NotBlank(message = "Tên chẩn đoán không được để trống")
    String name,

    String description

) {}
