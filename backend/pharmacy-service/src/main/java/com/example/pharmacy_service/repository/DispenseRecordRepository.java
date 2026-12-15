package com.example.pharmacy_service.repository;

import com.example.pharmacy_service.entity.DispenseRecord;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DispenseRecordRepository extends JpaRepository<DispenseRecord, Long> {

    @EntityGraph(attributePaths = "medicine")
    List<DispenseRecord> findAllByOrderByDispensedAtDescIdDesc();

    @EntityGraph(attributePaths = "medicine")
    List<DispenseRecord> findByPrescriptionIdOrderByIdAsc(Long prescriptionId);

    @EntityGraph(attributePaths = "medicine")
    List<DispenseRecord> findByMedicineIdOrderByDispensedAtDescIdDesc(Long medicineId);

    boolean existsByPrescriptionIdAndStatusIgnoreCase(Long prescriptionId, String status);

    boolean existsByPrescriptionIdAndMedicineIdAndStatusIgnoreCase(Long prescriptionId, Long medicineId, String status);
}
