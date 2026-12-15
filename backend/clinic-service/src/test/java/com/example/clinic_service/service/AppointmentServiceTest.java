package com.example.clinic_service.service;

import com.example.clinic_service.dto.AppointmentRequest;
import com.example.clinic_service.dto.AppointmentResponse;
import com.example.clinic_service.entity.Appointment;
import com.example.clinic_service.entity.AppointmentStatus;
import com.example.clinic_service.entity.Doctor;
import com.example.clinic_service.entity.Patient;
import com.example.clinic_service.entity.Specialty;
import com.example.clinic_service.entity.WorkSchedule;
import com.example.clinic_service.exception.BadRequestException;
import com.example.clinic_service.exception.ConflictException;
import com.example.clinic_service.repository.AppointmentRepository;
import com.example.clinic_service.repository.DoctorRepository;
import com.example.clinic_service.repository.PatientRepository;
import com.example.clinic_service.repository.WorkScheduleRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private PatientRepository patientRepository;

    @Mock
    private DoctorRepository doctorRepository;

    @Mock
    private WorkScheduleRepository workScheduleRepository;

    @InjectMocks
    private AppointmentService appointmentService;

    private Patient activePatient() {
        Patient p = new Patient();
        p.setId(1L);
        p.setFullName("Nguyễn Văn Bệnh Nhân");
        p.setPhone("0901112222");
        p.setStatus("ACTIVE");
        return p;
    }

    private Doctor activeDoctor() {
        Specialty s = new Specialty();
        s.setId(10L);
        s.setCode("CARDIO");
        s.setName("Tim mạch");

        Doctor d = new Doctor();
        d.setId(2L);
        d.setFullName("BS. Trần Bác Sĩ");
        d.setConsultationFee(new BigDecimal("250000"));
        d.setStatus("ACTIVE");
        d.setSpecialty(s);
        return d;
    }

    private WorkSchedule availableSchedule(Doctor doctor, LocalDate date) {
        WorkSchedule ws = new WorkSchedule();
        ws.setId(100L);
        ws.setDoctor(doctor);
        ws.setWorkDate(date);
        ws.setStartTime(LocalTime.of(8, 0));
        ws.setEndTime(LocalTime.of(12, 0));
        ws.setMaxBookings(1);
        ws.setStatus("AVAILABLE");
        return ws;
    }

    @Test
    void createAppointment_succeedsWithinWorkScheduleAndSavesPending() {
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        Patient patient = activePatient();
        Doctor doctor = activeDoctor();
        WorkSchedule ws = availableSchedule(doctor, tomorrow);

        AppointmentRequest request = new AppointmentRequest();
        request.setPatientId(1L);
        request.setDoctorId(2L);
        request.setAppointmentDate(tomorrow);
        request.setStartTime(LocalTime.of(9, 0));
        request.setEndTime(LocalTime.of(9, 30));
        request.setReason(" Đau đầu ");

        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findByIdForUpdate(2L)).thenReturn(Optional.of(doctor));
        when(workScheduleRepository.findByDoctorIdAndWorkDateOrderByStartTimeAsc(2L, tomorrow)).thenReturn(List.of(ws));
        when(appointmentRepository.countOverlappingDoctorAppointments(2L, tomorrow, LocalTime.of(9, 0), LocalTime.of(9, 30), null)).thenReturn(0L);
        when(appointmentRepository.countOverlappingPatientAppointments(1L, tomorrow, LocalTime.of(9, 0), LocalTime.of(9, 30), null)).thenReturn(0L);
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> {
            Appointment a = inv.getArgument(0);
            a.setId(50L);
            return a;
        });

        AppointmentResponse response = appointmentService.createAppointment(request);

        assertEquals(50L, response.getId());
        assertEquals(AppointmentStatus.PENDING, response.getStatus());
        assertEquals("Đau đầu", response.getReason());
        assertEquals(new BigDecimal("250000"), response.getConsultationFee());
    }

    @Test
    void createAppointment_rejectsPastDate() {
        AppointmentRequest request = new AppointmentRequest();
        request.setPatientId(1L);
        request.setDoctorId(2L);
        request.setAppointmentDate(LocalDate.now().minusDays(1));
        request.setStartTime(LocalTime.of(9, 0));
        request.setEndTime(LocalTime.of(9, 30));

        assertThrows(BadRequestException.class, () -> appointmentService.createAppointment(request));
        verify(appointmentRepository, never()).save(any());
    }

    @Test
    void createAppointment_rejectsOutsideWorkSchedule() {
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        Patient patient = activePatient();
        Doctor doctor = activeDoctor();
        WorkSchedule ws = availableSchedule(doctor, tomorrow);

        AppointmentRequest request = new AppointmentRequest();
        request.setPatientId(1L);
        request.setDoctorId(2L);
        request.setAppointmentDate(tomorrow);
        request.setStartTime(LocalTime.of(13, 0));
        request.setEndTime(LocalTime.of(13, 30));

        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findByIdForUpdate(2L)).thenReturn(Optional.of(doctor));
        when(workScheduleRepository.findByDoctorIdAndWorkDateOrderByStartTimeAsc(2L, tomorrow)).thenReturn(List.of(ws));

        assertThrows(BadRequestException.class, () -> appointmentService.createAppointment(request));
    }

    @Test
    void createAppointment_rejectsOverlappingDoctorAppointment() {
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        Patient patient = activePatient();
        Doctor doctor = activeDoctor();
        WorkSchedule ws = availableSchedule(doctor, tomorrow);

        AppointmentRequest request = new AppointmentRequest();
        request.setPatientId(1L);
        request.setDoctorId(2L);
        request.setAppointmentDate(tomorrow);
        request.setStartTime(LocalTime.of(9, 15));
        request.setEndTime(LocalTime.of(9, 45));

        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findByIdForUpdate(2L)).thenReturn(Optional.of(doctor));
        when(workScheduleRepository.findByDoctorIdAndWorkDateOrderByStartTimeAsc(2L, tomorrow)).thenReturn(List.of(ws));
        when(appointmentRepository.countOverlappingDoctorAppointments(2L, tomorrow, LocalTime.of(9, 15), LocalTime.of(9, 45), null)).thenReturn(1L);

        assertThrows(ConflictException.class, () -> appointmentService.createAppointment(request));
    }

    @Test
    void confirmAndCancelAppointment_respectsLifecycle() {
        Appointment a = new Appointment();
        a.setId(10L);
        a.setPatient(activePatient());
        a.setDoctor(activeDoctor());
        a.setAppointmentDate(LocalDate.now().plusDays(1));
        a.setStartTime(LocalTime.of(9, 0));
        a.setEndTime(LocalTime.of(9, 30));
        a.setStatus(AppointmentStatus.PENDING);

        when(appointmentRepository.findById(10L)).thenReturn(Optional.of(a));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

        AppointmentResponse confirmed = appointmentService.confirmAppointment(10L);
        assertEquals(AppointmentStatus.CONFIRMED, confirmed.getStatus());

        AppointmentResponse cancelled = appointmentService.cancelAppointment(10L);
        assertEquals(AppointmentStatus.CANCELLED, cancelled.getStatus());

        assertThrows(BadRequestException.class, () -> appointmentService.confirmAppointment(10L));
    }
}
