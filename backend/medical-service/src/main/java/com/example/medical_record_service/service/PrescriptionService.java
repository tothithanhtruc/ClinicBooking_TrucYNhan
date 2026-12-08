
package com.example.medical_record_service.service;

import com.example.medical_record_service.dto.PrescriptionRequest;
import com.example.medical_record_service.entity.MedicalRecord;
import com.example.medical_record_service.entity.Prescription;
import com.example.medical_record_service.entity.PrescriptionDetail;
import com.example.medical_record_service.repository.PrescriptionRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Set;

@Service
@Transactional
public class PrescriptionService {

    private final PrescriptionRepository repository;
    private final MedicalRecordService recordService;

    public PrescriptionService(
        PrescriptionRepository repository,
        MedicalRecordService recordService
    ) {
        this.repository = repository;
        this.recordService = recordService;
    }

    // Tạo đơn thuốc
    public Prescription create(PrescriptionRequest request) {

        MedicalRecord record =
            recordService.findById(request.medicalRecordId());

        Prescription prescription = new Prescription();

        prescription.setMedicalRecord(record);
        prescription.setNote(request.note());

        for (var item : request.details()) {

            PrescriptionDetail detail = new PrescriptionDetail();

            detail.setPrescription(prescription);
            detail.setMedicineId(item.medicineId());
            detail.setMedicineName(item.medicineName());
            detail.setDosage(item.dosage());
            detail.setQuantity(item.quantity());
            detail.setUsageInstruction(item.usageInstruction());

            prescription.getDetails().add(detail);
        }

        return repository.save(prescription);
    }

    // Lấy đơn thuốc theo hồ sơ khám
    @Transactional(readOnly = true)
    public List<Prescription> findByRecord(Long recordId) {

        recordService.findById(recordId);

        return repository.findByMedicalRecord_Id(recordId);
    }

    // Tìm đơn thuốc theo ID
    @Transactional(readOnly = true)
    public Prescription findById(Long id) {

        return repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Không tìm thấy đơn thuốc"
            ));
    }

    // Cập nhật trạng thái đơn thuốc
    public Prescription updateStatus(Long id, String status) {

        Prescription prescription = findById(id);

        Set<String> allowedStatuses = Set.of(
            "PENDING",
            "DISPENSED",
            "CANCELLED"
        );

        if (status == null || !allowedStatuses.contains(status)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Trạng thái đơn thuốc không hợp lệ"
            );
        }

        prescription.setStatus(status);

        return repository.save(prescription);
    }
}
