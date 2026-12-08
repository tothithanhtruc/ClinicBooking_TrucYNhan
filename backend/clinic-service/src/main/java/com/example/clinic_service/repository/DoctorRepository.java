package com.example.clinic_service.repository;

import com.example.clinic_service.entity.Doctor;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {

    @Override
    @EntityGraph(attributePaths = "specialty")
    List<Doctor> findAll();

    @Override
    @EntityGraph(attributePaths = "specialty")
    Optional<Doctor> findById(Long id);

    @EntityGraph(attributePaths = "specialty")
    List<Doctor> findBySpecialtyId(Long specialtyId);

    @EntityGraph(attributePaths = "specialty")
    List<Doctor> findByStatusIgnoreCase(String status);

    @EntityGraph(attributePaths = "specialty")
    List<Doctor> findBySpecialtyIdAndStatusIgnoreCase(Long specialtyId, String status);

    @EntityGraph(attributePaths = "specialty")
    Optional<Doctor> findByUserId(Long userId);

    boolean existsByEmail(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    boolean existsByUserId(Long userId);

    boolean existsByUserIdAndIdNot(Long userId, Long id);

    boolean existsBySpecialtyId(Long specialtyId);
}
