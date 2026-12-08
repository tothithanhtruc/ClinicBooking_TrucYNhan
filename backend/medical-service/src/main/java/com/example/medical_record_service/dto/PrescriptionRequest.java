package com.example.medical_record_service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;

import java.util.List;

public record PrescriptionRequest(

    @NotNull(message = "Medical Record ID không được để trống")
    Long medicalRecordId,

    String note,

    @NotEmpty(message = "Đơn thuốc phải có ít nhất một loại thuốc")
    List<@Valid PrescriptionDetailRequest> details

) {

    public record PrescriptionDetailRequest(

        @NotNull(message = "Medicine ID không được để trống")
        Long medicineId,

        String medicineName,

        String dosage,

        @NotNull(message = "Số lượng không được để trống")
        @Min(value = 1, message = "Số lượng phải lớn hơn 0")
        Integer quantity,

        String usageInstruction

    ) {}
}
