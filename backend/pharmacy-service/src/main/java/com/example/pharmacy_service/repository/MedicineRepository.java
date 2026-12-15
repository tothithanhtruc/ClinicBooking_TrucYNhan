package com.example.pharmacy_service.repository;

import com.example.pharmacy_service.entity.Medicine;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MedicineRepository extends JpaRepository<Medicine, Long> {

    boolean existsByMedicineCodeIgnoreCase(String medicineCode);

    boolean existsByMedicineCodeIgnoreCaseAndIdNot(String medicineCode, Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM Medicine m WHERE m.id = :id")
    Optional<Medicine> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT m
            FROM Medicine m
            WHERE (:status IS NULL OR UPPER(m.status) = UPPER(:status))
              AND (
                    :keyword IS NULL
                    OR LOWER(m.medicineCode) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(m.medicineName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR (m.manufacturer IS NOT NULL AND LOWER(m.manufacturer) LIKE LOWER(CONCAT('%', :keyword, '%')))
                  )
            ORDER BY m.id DESC
            """)
    List<Medicine> searchMedicines(
            @Param("keyword") String keyword,
            @Param("status") String status
    );
}
