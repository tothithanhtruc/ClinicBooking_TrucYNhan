package com.example.clinic_service.repository;

import com.example.clinic_service.entity.Doctor;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM Doctor d JOIN FETCH d.specialty WHERE d.id = :id")
    Optional<Doctor> findByIdForUpdate(@Param("id") Long id);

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
