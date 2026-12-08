package com.example.medical_record_service.dto;

import jakarta.validation.constraints.NotNull;

public record MedicalRecordRequest(

    @NotNull(message = "Patient ID không được để trống")
    Long patientId,

    @NotNull(message = "Doctor ID không được để trống")
    Long doctorId,

    Long appointmentId,

    String symptoms,

    String examination,

    String notes

) {}
