
package com.example.clinic_service.repository;

import com.example.clinic_service.entity.WorkSchedule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface WorkScheduleRepository extends JpaRepository<WorkSchedule, Long> {

    List<WorkSchedule> findByDoctorId(Long doctorId);

    List<WorkSchedule> findByDoctorIdAndWorkDate(
            Long doctorId,
            LocalDate workDate
    );
}
