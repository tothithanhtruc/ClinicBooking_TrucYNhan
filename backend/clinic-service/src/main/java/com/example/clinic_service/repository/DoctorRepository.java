
package com.example.clinic_service.repository;

import com.example.clinic_service.entity.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {

    List<Doctor> findBySpecialtyId(Long specialtyId);

    boolean existsByEmail(String email);
}
