package com.example.clinic_service.service;

import com.example.clinic_service.dto.TimeSlotResponse;
import com.example.clinic_service.dto.WorkScheduleRequest;
import com.example.clinic_service.dto.WorkScheduleResponse;
import com.example.clinic_service.entity.Doctor;
import com.example.clinic_service.entity.Specialty;
import com.example.clinic_service.entity.WorkSchedule;
import com.example.clinic_service.exception.BadRequestException;
import com.example.clinic_service.exception.ConflictException;
import com.example.clinic_service.exception.ResourceNotFoundException;
import com.example.clinic_service.repository.DoctorRepository;
import com.example.clinic_service.repository.WorkScheduleRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WorkScheduleServiceTest {

    @Mock
    private WorkScheduleRepository workScheduleRepository;

    @Mock
    private DoctorRepository doctorRepository;

    @InjectMocks
    private WorkScheduleService workScheduleService;

    private Doctor createActiveDoctor() {
        Specialty specialty = new Specialty();
        specialty.setId(1L);
        specialty.setCode("CARDIO");
        specialty.setName("Tim mạch");

        Doctor doctor = new Doctor();
        doctor.setId(5L);
        doctor.setFullName("BS. Trần Văn C");
        doctor.setStatus("ACTIVE");
        doctor.setSpecialty(specialty);
        return doctor;
    }

    @Test
    void createWorkSchedule_success() {
        Doctor doctor = createActiveDoctor();
        WorkScheduleRequest request = new WorkScheduleRequest();
        request.setDoctorId(5L);
        request.setWorkDate(LocalDate.of(2026, 12, 15));
        request.setStartTime(LocalTime.of(8, 0));
        request.setEndTime(LocalTime.of(11, 30));
        request.setSlotDurationMinutes(30);
        request.setMaxBookings(2);
        request.setStatus(null);

        when(doctorRepository.findById(5L)).thenReturn(Optional.of(doctor));
        when(workScheduleRepository.existsOverlappingSchedule(
                5L, LocalDate.of(2026, 12, 15), LocalTime.of(8, 0), LocalTime.of(11, 30), null))
                .thenReturn(false);
        when(workScheduleRepository.save(any(WorkSchedule.class))).thenAnswer(inv -> {
            WorkSchedule ws = inv.getArgument(0);
            ws.setId(100L);
            return ws;
        });

        WorkScheduleResponse response = workScheduleService.createWorkSchedule(request);

        assertEquals(100L, response.getId());
        assertEquals(5L, response.getDoctorId());
        assertEquals("AVAILABLE", response.getStatus());
        assertEquals(30, response.getSlotDurationMinutes());
        assertEquals(2, response.getMaxBookings());
    }

    @Test
    void createWorkSchedule_throwsBadRequestWhenEndBeforeStart() {
        Doctor doctor = createActiveDoctor();
        WorkScheduleRequest request = new WorkScheduleRequest();
        request.setDoctorId(5L);
        request.setWorkDate(LocalDate.of(2026, 12, 15));
        request.setStartTime(LocalTime.of(11, 0));
        request.setEndTime(LocalTime.of(9, 0));

        when(doctorRepository.findById(5L)).thenReturn(Optional.of(doctor));

        assertThrows(BadRequestException.class, () -> workScheduleService.createWorkSchedule(request));
    }

    @Test
    void createWorkSchedule_throwsBadRequestWhenSlotDurationExceedsShift() {
        Doctor doctor = createActiveDoctor();
        WorkScheduleRequest request = new WorkScheduleRequest();
        request.setDoctorId(5L);
        request.setWorkDate(LocalDate.of(2026, 12, 15));
        request.setStartTime(LocalTime.of(8, 0));
        request.setEndTime(LocalTime.of(8, 20));
        request.setSlotDurationMinutes(30);

        when(doctorRepository.findById(5L)).thenReturn(Optional.of(doctor));

        assertThrows(BadRequestException.class, () -> workScheduleService.createWorkSchedule(request));
    }

    @Test
    void createWorkSchedule_throwsConflictWhenOverlapping() {
        Doctor doctor = createActiveDoctor();
        WorkScheduleRequest request = new WorkScheduleRequest();
        request.setDoctorId(5L);
        request.setWorkDate(LocalDate.of(2026, 12, 15));
        request.setStartTime(LocalTime.of(9, 0));
        request.setEndTime(LocalTime.of(12, 0));

        when(doctorRepository.findById(5L)).thenReturn(Optional.of(doctor));
        when(workScheduleRepository.existsOverlappingSchedule(
                5L, LocalDate.of(2026, 12, 15), LocalTime.of(9, 0), LocalTime.of(12, 0), null))
                .thenReturn(true);

        assertThrows(ConflictException.class, () -> workScheduleService.createWorkSchedule(request));
        verify(workScheduleRepository, never()).save(any());
    }

    @Test
    void createWorkSchedule_throwsBadRequestWhenDoctorInactive() {
        Doctor doctor = createActiveDoctor();
        doctor.setStatus("INACTIVE");

        WorkScheduleRequest request = new WorkScheduleRequest();
        request.setDoctorId(5L);
        request.setWorkDate(LocalDate.of(2026, 12, 15));
        request.setStartTime(LocalTime.of(8, 0));
        request.setEndTime(LocalTime.of(10, 0));

        when(doctorRepository.findById(5L)).thenReturn(Optional.of(doctor));

        assertThrows(BadRequestException.class, () -> workScheduleService.createWorkSchedule(request));
    }

    @Test
    void getScheduleSlots_generatesExactSlotsAndHandlesNearMidnightSafely() {
        Doctor doctor = createActiveDoctor();
        WorkSchedule schedule = new WorkSchedule();
        schedule.setId(7L);
        schedule.setDoctor(doctor);
        schedule.setWorkDate(LocalDate.of(2026, 12, 15));
        schedule.setStartTime(LocalTime.of(23, 0));
        schedule.setEndTime(LocalTime.of(23, 50));
        schedule.setSlotDurationMinutes(30);
        schedule.setMaxBookings(1);
        schedule.setStatus("AVAILABLE");

        when(workScheduleRepository.findById(7L)).thenReturn(Optional.of(schedule));

        List<TimeSlotResponse> slots = workScheduleService.getScheduleSlots(7L);

        assertEquals(1, slots.size());
        assertEquals(LocalTime.of(23, 0), slots.get(0).getStartTime());
        assertEquals(LocalTime.of(23, 30), slots.get(0).getEndTime());
    }

    @Test
    void getDoctorAvailableSlots_excludesCancelledSchedules() {
        Doctor doctor = createActiveDoctor();
        LocalDate date = LocalDate.of(2026, 12, 15);

        WorkSchedule available = new WorkSchedule();
        available.setId(1L);
        available.setDoctor(doctor);
        available.setWorkDate(date);
        available.setStartTime(LocalTime.of(8, 0));
        available.setEndTime(LocalTime.of(9, 0));
        available.setSlotDurationMinutes(30);
        available.setMaxBookings(1);
        available.setStatus("AVAILABLE");

        WorkSchedule cancelled = new WorkSchedule();
        cancelled.setId(2L);
        cancelled.setDoctor(doctor);
        cancelled.setWorkDate(date);
        cancelled.setStartTime(LocalTime.of(14, 0));
        cancelled.setEndTime(LocalTime.of(16, 0));
        cancelled.setSlotDurationMinutes(30);
        cancelled.setMaxBookings(1);
        cancelled.setStatus("CANCELLED");

        when(doctorRepository.existsById(5L)).thenReturn(true);
        when(workScheduleRepository.findByDoctorIdAndWorkDateOrderByStartTimeAsc(5L, date))
                .thenReturn(List.of(available, cancelled));

        List<TimeSlotResponse> slots = workScheduleService.getDoctorAvailableSlots(5L, date);

        assertEquals(2, slots.size());
        assertEquals(LocalTime.of(8, 0), slots.get(0).getStartTime());
        assertEquals(LocalTime.of(8, 30), slots.get(1).getStartTime());
    }

    @Test
    void updateWorkScheduleStatus_checksOverlapWhenReopeningCancelledSchedule() {
        Doctor doctor = createActiveDoctor();
        WorkSchedule cancelled = new WorkSchedule();
        cancelled.setId(9L);
        cancelled.setDoctor(doctor);
        cancelled.setWorkDate(LocalDate.of(2026, 12, 15));
        cancelled.setStartTime(LocalTime.of(8, 0));
        cancelled.setEndTime(LocalTime.of(10, 0));
        cancelled.setStatus("CANCELLED");

        when(workScheduleRepository.findById(9L)).thenReturn(Optional.of(cancelled));
        when(workScheduleRepository.existsOverlappingSchedule(
                5L, LocalDate.of(2026, 12, 15), LocalTime.of(8, 0), LocalTime.of(10, 0), 9L))
                .thenReturn(true);

        assertThrows(ConflictException.class, () -> workScheduleService.updateWorkScheduleStatus(9L, "AVAILABLE"));
    }

    @Test
    void getWorkScheduleById_throwsNotFound() {
        when(workScheduleRepository.findById(404L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> workScheduleService.getWorkScheduleById(404L));
    }
}
