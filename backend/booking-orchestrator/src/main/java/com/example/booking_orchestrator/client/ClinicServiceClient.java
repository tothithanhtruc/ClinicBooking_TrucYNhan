package com.example.booking_orchestrator.client;

import com.example.booking_orchestrator.dto.ClinicAppointmentRequest;
import com.example.booking_orchestrator.dto.ClinicAppointmentResponse;
import com.example.booking_orchestrator.dto.ClinicDoctorDto;
import com.example.booking_orchestrator.dto.ClinicPatientDto;
import com.example.booking_orchestrator.dto.ClinicWorkScheduleDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import java.time.LocalDate;
import java.util.List;

@FeignClient(name = "clinic-service")
public interface ClinicServiceClient {

    @GetMapping("/api/clinic/patients/{id}")
    ClinicPatientDto getPatientById(@PathVariable("id") Long id);

    @GetMapping("/api/clinic/doctors/{id}")
    ClinicDoctorDto getDoctorById(@PathVariable("id") Long id);

    @GetMapping("/api/clinic/work-schedules/doctor/{doctorId}/available")
    List<ClinicWorkScheduleDto> getAvailableSchedulesByDoctor(
            @PathVariable("doctorId") Long doctorId,
            @RequestParam("workDate") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate workDate);

    @GetMapping("/api/clinic/appointments")
    List<ClinicAppointmentResponse> getAppointments(
            @RequestParam(value = "patientId", required = false) Long patientId,
            @RequestParam(value = "doctorId", required = false) Long doctorId,
            @RequestParam(value = "appointmentDate", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate appointmentDate);

    @GetMapping("/api/clinic/appointments/{id}")
    ClinicAppointmentResponse getAppointmentById(@PathVariable("id") Long id);

    @PostMapping("/api/clinic/appointments")
    ClinicAppointmentResponse createAppointment(@RequestBody ClinicAppointmentRequest request);

    @PutMapping("/api/clinic/appointments/{id}/confirm")
    ClinicAppointmentResponse confirmAppointment(@PathVariable("id") Long id);

    @PutMapping("/api/clinic/appointments/{id}/cancel")
    ClinicAppointmentResponse cancelAppointment(@PathVariable("id") Long id);
}
