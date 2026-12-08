package com.example.clinic_service.repository;

import com.example.clinic_service.entity.WorkSchedule;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface WorkScheduleRepository extends JpaRepository<WorkSchedule, Long> {

    @Override
    @EntityGraph(attributePaths = {"doctor", "doctor.specialty"})
    List<WorkSchedule> findAll();

    @Override
    @EntityGraph(attributePaths = {"doctor", "doctor.specialty"})
    Optional<WorkSchedule> findById(Long id);

    @EntityGraph(attributePaths = {"doctor", "doctor.specialty"})
    List<WorkSchedule> findByDoctorId(Long doctorId);

    @EntityGraph(attributePaths = {"doctor", "doctor.specialty"})
    List<WorkSchedule> findByDoctorIdOrderByWorkDateAscStartTimeAsc(Long doctorId);

    @EntityGraph(attributePaths = {"doctor", "doctor.specialty"})
    List<WorkSchedule> findByDoctorIdAndWorkDate(Long doctorId, LocalDate workDate);

    @EntityGraph(attributePaths = {"doctor", "doctor.specialty"})
    List<WorkSchedule> findByDoctorIdAndWorkDateOrderByStartTimeAsc(Long doctorId, LocalDate workDate);

    @EntityGraph(attributePaths = {"doctor", "doctor.specialty"})
    List<WorkSchedule> findByDoctorIdAndWorkDateBetweenOrderByWorkDateAscStartTimeAsc(
            Long doctorId,
            LocalDate fromDate,
            LocalDate toDate
    );

    @EntityGraph(attributePaths = {"doctor", "doctor.specialty"})
    List<WorkSchedule> findByDoctorSpecialtyIdOrderByWorkDateAscStartTimeAsc(Long specialtyId);

    @EntityGraph(attributePaths = {"doctor", "doctor.specialty"})
    List<WorkSchedule> findByWorkDateOrderByStartTimeAsc(LocalDate workDate);

    boolean existsByDoctorId(Long doctorId);

    @Query("""
            SELECT CASE WHEN COUNT(ws) > 0 THEN true ELSE false END
            FROM WorkSchedule ws
            WHERE ws.doctor.id = :doctorId
              AND ws.workDate = :workDate
              AND UPPER(ws.status) <> 'CANCELLED'
              AND ws.startTime < :endTime
              AND ws.endTime > :startTime
              AND (:excludeId IS NULL OR ws.id <> :excludeId)
            """)
    boolean existsOverlappingSchedule(
            @Param("doctorId") Long doctorId,
            @Param("workDate") LocalDate workDate,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("excludeId") Long excludeId
    );
}
