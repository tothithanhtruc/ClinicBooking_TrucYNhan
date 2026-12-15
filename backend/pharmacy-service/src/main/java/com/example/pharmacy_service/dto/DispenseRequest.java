package com.example.pharmacy_service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public class DispenseRequest {

    @NotNull(message = "prescriptionId không được để trống")
    private Long prescriptionId;

    @NotEmpty(message = "Danh sách thuốc cần cấp phát không được để trống")
    @Valid
    private List<DispenseItemRequest> items;

    public Long getPrescriptionId() { return prescriptionId; }
    public void setPrescriptionId(Long prescriptionId) { this.prescriptionId = prescriptionId; }

    public List<DispenseItemRequest> getItems() { return items; }
    public void setItems(List<DispenseItemRequest> items) { this.items = items; }

    public static class DispenseItemRequest {

        @NotNull(message = "medicineId không được để trống")
        private Long medicineId;

        @NotNull(message = "Số lượng xuất không được để trống")
        @Min(value = 1, message = "Số lượng xuất phải ít nhất là 1")
        private Integer quantity;

        public Long getMedicineId() { return medicineId; }
        public void setMedicineId(Long medicineId) { this.medicineId = medicineId; }

        public Integer getQuantity() { return quantity; }
        public void setQuantity(Integer quantity) { this.quantity = quantity; }
    }
}
