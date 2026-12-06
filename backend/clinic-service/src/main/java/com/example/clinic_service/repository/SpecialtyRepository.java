
package com.example.clinic_service.repository;

import com.example.clinic_service.entity.Specialty;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SpecialtyRepository extends JpaRepository<Specialty, Long> {

    Optional<Specialty> findByCode(String code);

    boolean existsByCode(String code);
}
