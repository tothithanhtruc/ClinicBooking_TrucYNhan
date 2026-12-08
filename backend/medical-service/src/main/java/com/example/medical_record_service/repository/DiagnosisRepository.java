
package com.example.medical_record_service.repository;

import com.example.medical_record_service.entity.Diagnosis;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DiagnosisRepository
        extends JpaRepository<Diagnosis, Long> {

    List<Diagnosis> findByMedicalRecord_Id(Long recordId);
}
