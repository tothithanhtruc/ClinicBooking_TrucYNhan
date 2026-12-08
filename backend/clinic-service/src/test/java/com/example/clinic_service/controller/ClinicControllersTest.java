package com.example.clinic_service.controller;

import com.example.clinic_service.dto.DoctorResponse;
import com.example.clinic_service.dto.SpecialtyResponse;
import com.example.clinic_service.dto.WorkScheduleResponse;
import com.example.clinic_service.exception.ConflictException;
import com.example.clinic_service.exception.GlobalExceptionHandler;
import com.example.clinic_service.exception.ResourceNotFoundException;
import com.example.clinic_service.service.DoctorService;
import com.example.clinic_service.service.SpecialtyService;
import com.example.clinic_service.service.WorkScheduleService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class ClinicControllersTest {

    @Mock
    private SpecialtyService specialtyService;

    @Mock
    private DoctorService doctorService;

    @Mock
    private WorkScheduleService workScheduleService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(
                        new SpecialtyController(specialtyService),
                        new DoctorController(doctorService),
                        new WorkScheduleController(workScheduleService)
                )
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void createSpecialty_returns201() throws Exception {
        SpecialtyResponse response = new SpecialtyResponse();
        response.setId(1L);
        response.setCode("CARDIO");
        response.setName("Tim mạch");
        response.setStatus("ACTIVE");

        when(specialtyService.createSpecialty(any())).thenReturn(response);

        mockMvc.perform(post("/api/clinic/specialties")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "code": "CARDIO",
                                  "name": "Tim mạch"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.code").value("CARDIO"));
    }

    @Test
    void createSpecialty_returns400OnBlankCode() throws Exception {
        mockMvc.perform(post("/api/clinic/specialties")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "code": "",
                                  "name": "Tim mạch"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.code").exists());
    }

    @Test
    void getDoctorById_returns404WhenNotFound() throws Exception {
        when(doctorService.getDoctorById(999L))
                .thenThrow(new ResourceNotFoundException("Không tìm thấy bác sĩ ID: 999"));

        mockMvc.perform(get("/api/clinic/doctors/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Không tìm thấy bác sĩ ID: 999"));
    }

    @Test
    void createDoctor_returns201() throws Exception {
        DoctorResponse response = new DoctorResponse();
        response.setId(10L);
        response.setSpecialtyId(1L);
        response.setFullName("BS. Nguyễn Văn A");
        response.setEmail("a@clinic.com");
        response.setConsultationFee(new BigDecimal("250000"));
        response.setStatus("ACTIVE");

        when(doctorService.createDoctor(any())).thenReturn(response);

        mockMvc.perform(post("/api/clinic/doctors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "specialtyId": 1,
                                  "fullName": "BS. Nguyễn Văn A",
                                  "email": "a@clinic.com",
                                  "consultationFee": 250000
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.fullName").value("BS. Nguyễn Văn A"));
    }

    @Test
    void createWorkSchedule_returns201() throws Exception {
        WorkScheduleResponse response = new WorkScheduleResponse();
        response.setId(5L);
        response.setDoctorId(10L);
        response.setDoctorName("BS. Nguyễn Văn A");
        response.setWorkDate(LocalDate.of(2026, 12, 20));
        response.setStartTime(LocalTime.of(8, 0));
        response.setEndTime(LocalTime.of(12, 0));
        response.setSlotDurationMinutes(30);
        response.setMaxBookings(1);
        response.setStatus("AVAILABLE");

        when(workScheduleService.createWorkSchedule(any())).thenReturn(response);

        mockMvc.perform(post("/api/clinic/work-schedules")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "doctorId": 10,
                                  "workDate": "2026-12-20",
                                  "startTime": "08:00:00",
                                  "endTime": "12:00:00",
                                  "slotDurationMinutes": 30,
                                  "maxBookings": 1
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(5))
                .andExpect(jsonPath("$.status").value("AVAILABLE"));
    }

    @Test
    void createWorkSchedule_returns409OnOverlap() throws Exception {
        when(workScheduleService.createWorkSchedule(any()))
                .thenThrow(new ConflictException("Bác sĩ đã có lịch làm việc trùng thời gian trong ngày 2026-12-20"));

        mockMvc.perform(post("/api/clinic/work-schedules")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "doctorId": 10,
                                  "workDate": "2026-12-20",
                                  "startTime": "09:00:00",
                                  "endTime": "11:00:00"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }
}
