package com.example.clinic_service.repository;

import com.example.clinic_service.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {

    Optional<Patient> findByUserId(Long userId);

    boolean existsByPhone(String phone);

    boolean existsByPhoneAndIdNot(String phone, Long id);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    boolean existsByUserId(Long userId);

    boolean existsByUserIdAndIdNot(Long userId, Long id);

    @Query("""
            SELECT p
            FROM Patient p
            WHERE (:status IS NULL OR UPPER(p.status) = UPPER(:status))
              AND (
                    :keyword IS NULL
                    OR LOWER(p.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(p.phone) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR (p.email IS NOT NULL AND LOWER(p.email) LIKE LOWER(CONCAT('%', :keyword, '%')))
                  )
            ORDER BY p.id DESC
            """)
    List<Patient> searchPatients(
            @Param("keyword") String keyword,
            @Param("status") String status
    );
}
