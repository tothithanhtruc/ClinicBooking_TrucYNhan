package com.example.medical_record_service.repository;

import com.example.medical_record_service.entity.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PrescriptionRepository
        extends JpaRepository<Prescription, Long> {

    List<Prescription> findByMedicalRecord_Id(Long recordId);
}
