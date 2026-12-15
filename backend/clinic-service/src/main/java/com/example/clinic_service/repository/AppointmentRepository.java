package com.example.clinic_service.repository;

import com.example.clinic_service.entity.Appointment;
import com.example.clinic_service.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    @Override
    @EntityGraph(attributePaths = {"patient", "doctor", "doctor.specialty"})
    List<Appointment> findAll();

    @Override
    @EntityGraph(attributePaths = {"patient", "doctor", "doctor.specialty"})
    Optional<Appointment> findById(Long id);

    @EntityGraph(attributePaths = {"patient", "doctor", "doctor.specialty"})
    List<Appointment> findByPatientIdOrderByAppointmentDateDescStartTimeAsc(Long patientId);

    @EntityGraph(attributePaths = {"patient", "doctor", "doctor.specialty"})
    List<Appointment> findByDoctorIdOrderByAppointmentDateDescStartTimeAsc(Long doctorId);

    @EntityGraph(attributePaths = {"patient", "doctor", "doctor.specialty"})
    List<Appointment> findByDoctorIdAndAppointmentDateOrderByStartTimeAsc(Long doctorId, LocalDate appointmentDate);

    @EntityGraph(attributePaths = {"patient", "doctor", "doctor.specialty"})
    List<Appointment> findByStatusOrderByAppointmentDateDescStartTimeAsc(AppointmentStatus status);

    @EntityGraph(attributePaths = {"patient", "doctor", "doctor.specialty"})
    List<Appointment> findByAppointmentDateOrderByStartTimeAsc(LocalDate appointmentDate);

    @Query("""
            SELECT COUNT(a)
            FROM Appointment a
            WHERE a.doctor.id = :doctorId
              AND a.appointmentDate = :appointmentDate
              AND a.status <> com.example.clinic_service.entity.AppointmentStatus.CANCELLED
              AND a.startTime < :endTime
              AND a.endTime > :startTime
              AND (:excludeId IS NULL OR a.id <> :excludeId)
            """)
    long countOverlappingDoctorAppointments(
            @Param("doctorId") Long doctorId,
            @Param("appointmentDate") LocalDate appointmentDate,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("excludeId") Long excludeId
    );

    @Query("""
            SELECT COUNT(a)
            FROM Appointment a
            WHERE a.patient.id = :patientId
              AND a.appointmentDate = :appointmentDate
              AND a.status <> com.example.clinic_service.entity.AppointmentStatus.CANCELLED
              AND a.startTime < :endTime
              AND a.endTime > :startTime
              AND (:excludeId IS NULL OR a.id <> :excludeId)
            """)
    long countOverlappingPatientAppointments(
            @Param("patientId") Long patientId,
            @Param("appointmentDate") LocalDate appointmentDate,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("excludeId") Long excludeId
    );
}
