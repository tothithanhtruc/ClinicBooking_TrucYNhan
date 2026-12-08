
package com.example.medical_record_service.service;

import com.example.medical_record_service.dto.MedicalRecordRequest;
import com.example.medical_record_service.entity.MedicalRecord;
import com.example.medical_record_service.repository.MedicalRecordRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.List;

@Service
@Transactional
public class MedicalRecordService {

    private final MedicalRecordRepository repository;

    public MedicalRecordService(MedicalRecordRepository repository) {
        this.repository = repository;
    }

    // Tạo hồ sơ khám bệnh
    public MedicalRecord create(MedicalRecordRequest request) {

        MedicalRecord record = new MedicalRecord();

        record.setPatientId(request.patientId());
        record.setDoctorId(request.doctorId());
        record.setAppointmentId(request.appointmentId());
        record.setSymptoms(request.symptoms());
        record.setExamination(request.examination());
        record.setNotes(request.notes());

        return repository.save(record);
    }

    // Lấy tất cả hồ sơ
    @Transactional(readOnly = true)
    public List<MedicalRecord> findAll() {
        return repository.findAll();
    }

    // Tìm hồ sơ theo ID
    @Transactional(readOnly = true)
    public MedicalRecord findById(Long id) {

        return repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Không tìm thấy hồ sơ khám bệnh"
            ));
    }

    // Tìm hồ sơ theo bệnh nhân
    @Transactional(readOnly = true)
    public List<MedicalRecord> findByPatient(Long patientId) {
        return repository.findByPatientId(patientId);
    }

    // Cập nhật hồ sơ
    public MedicalRecord update(
        Long id,
        MedicalRecordRequest request
    ) {

        MedicalRecord record = findById(id);

        record.setPatientId(request.patientId());
        record.setDoctorId(request.doctorId());
        record.setAppointmentId(request.appointmentId());
        record.setSymptoms(request.symptoms());
        record.setExamination(request.examination());
        record.setNotes(request.notes());

        return repository.save(record);
    }

    // Xóa hồ sơ
    public void delete(Long id) {

        MedicalRecord record = findById(id);

        repository.delete(record);
    }
}
