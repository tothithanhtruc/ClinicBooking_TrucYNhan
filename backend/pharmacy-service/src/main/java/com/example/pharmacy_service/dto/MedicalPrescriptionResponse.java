package com.example.pharmacy_service.dto;

import java.time.LocalDateTime;
import java.util.List;

public class MedicalPrescriptionResponse {

    private Long id;
    private LocalDateTime prescribedAt;
    private String note;
    private String status;
    private List<DetailItem> details;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LocalDateTime getPrescribedAt() { return prescribedAt; }
    public void setPrescribedAt(LocalDateTime prescribedAt) { this.prescribedAt = prescribedAt; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public List<DetailItem> getDetails() { return details; }
    public void setDetails(List<DetailItem> details) { this.details = details; }

    public static class DetailItem {
        private Long id;
        private Long medicineId;
        private String medicineName;
        private String dosage;
        private Integer quantity;
        private String usageInstruction;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public Long getMedicineId() { return medicineId; }
        public void setMedicineId(Long medicineId) { this.medicineId = medicineId; }

        public String getMedicineName() { return medicineName; }
        public void setMedicineName(String medicineName) { this.medicineName = medicineName; }

        public String getDosage() { return dosage; }
        public void setDosage(String dosage) { this.dosage = dosage; }

        public Integer getQuantity() { return quantity; }
        public void setQuantity(Integer quantity) { this.quantity = quantity; }

        public String getUsageInstruction() { return usageInstruction; }
        public void setUsageInstruction(String usageInstruction) { this.usageInstruction = usageInstruction; }
    }
}
