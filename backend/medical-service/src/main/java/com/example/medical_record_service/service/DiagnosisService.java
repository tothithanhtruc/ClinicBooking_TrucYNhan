
package com.example.medical_record_service.service;

import com.example.medical_record_service.dto.DiagnosisRequest;
import com.example.medical_record_service.entity.Diagnosis;
import com.example.medical_record_service.entity.MedicalRecord;
import com.example.medical_record_service.repository.DiagnosisRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class DiagnosisService {

    private final DiagnosisRepository diagnosisRepository;
    private final MedicalRecordService recordService;

    public DiagnosisService(
        DiagnosisRepository diagnosisRepository,
        MedicalRecordService recordService
    ) {
        this.diagnosisRepository = diagnosisRepository;
        this.recordService = recordService;
    }

    // Tạo chẩn đoán
    public Diagnosis create(
        Long recordId,
        DiagnosisRequest request
    ) {

        MedicalRecord record = recordService.findById(recordId);

        Diagnosis diagnosis = new Diagnosis();

        diagnosis.setMedicalRecord(record);
        diagnosis.setCode(request.code());
        diagnosis.setName(request.name());
        diagnosis.setDescription(request.description());

        return diagnosisRepository.save(diagnosis);
    }

    // Lấy danh sách chẩn đoán theo hồ sơ
    @Transactional(readOnly = true)
    public List<Diagnosis> findByRecord(Long recordId) {

        recordService.findById(recordId);

        return diagnosisRepository.findByMedicalRecord_Id(recordId);
    }
}
