package com.example.clinic_service.service;

import com.example.clinic_service.dto.DoctorRequest;
import com.example.clinic_service.dto.DoctorResponse;
import com.example.clinic_service.entity.Doctor;
import com.example.clinic_service.entity.Specialty;
import com.example.clinic_service.exception.ConflictException;
import com.example.clinic_service.exception.ResourceNotFoundException;
import com.example.clinic_service.repository.DoctorRepository;
import com.example.clinic_service.repository.SpecialtyRepository;
import com.example.clinic_service.repository.WorkScheduleRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DoctorServiceTest {

    @Mock
    private DoctorRepository doctorRepository;

    @Mock
    private SpecialtyRepository specialtyRepository;

    @Mock
    private WorkScheduleRepository workScheduleRepository;

    @InjectMocks
    private DoctorService doctorService;

    private Specialty createSpecialty() {
        Specialty s = new Specialty();
        s.setId(10L);
        s.setCode("CARDIO");
        s.setName("Tim mạch");
        s.setStatus("ACTIVE");
        return s;
    }

    @Test
    void createDoctor_handlesNullDefaultsAndMapsSpecialty() {
        Specialty specialty = createSpecialty();
        DoctorRequest request = new DoctorRequest();
        request.setUserId(100L);
        request.setSpecialtyId(10L);
        request.setFullName(" BS. Nguyễn Văn A ");
        request.setEmail(" DrA@Clinic.com ");
        request.setExperienceYears(null);
        request.setConsultationFee(new BigDecimal("300000"));
        request.setStatus(null);

        when(doctorRepository.existsByEmailIgnoreCase("dra@clinic.com")).thenReturn(false);
        when(doctorRepository.existsByUserId(100L)).thenReturn(false);
        when(specialtyRepository.findById(10L)).thenReturn(Optional.of(specialty));
        when(doctorRepository.save(any(Doctor.class))).thenAnswer(inv -> {
            Doctor d = inv.getArgument(0);
            d.setId(1L);
            return d;
        });

        DoctorResponse response = doctorService.createDoctor(request);

        assertEquals(1L, response.getId());
        assertEquals("BS. Nguyễn Văn A", response.getFullName());
        assertEquals("dra@clinic.com", response.getEmail());
        assertEquals(0, response.getExperienceYears());
        assertEquals("ACTIVE", response.getStatus());
        assertEquals(10L, response.getSpecialtyId());
        assertEquals("CARDIO", response.getSpecialtyCode());
    }

    @Test
    void createDoctor_throwsConflictOnDuplicateUserId() {
        DoctorRequest request = new DoctorRequest();
        request.setUserId(100L);
        request.setSpecialtyId(10L);
        request.setFullName("BS. A");
        request.setEmail("a@clinic.com");

        when(doctorRepository.existsByEmailIgnoreCase("a@clinic.com")).thenReturn(false);
        when(doctorRepository.existsByUserId(100L)).thenReturn(true);

        assertThrows(ConflictException.class, () -> doctorService.createDoctor(request));
        verify(doctorRepository, never()).save(any());
    }

    @Test
    void updateDoctor_throwsConflictOnDuplicateEmailForAnotherDoctor() {
        Specialty specialty = createSpecialty();
        Doctor existing = new Doctor();
        existing.setId(1L);
        existing.setEmail("old@clinic.com");
        existing.setSpecialty(specialty);

        DoctorRequest request = new DoctorRequest();
        request.setSpecialtyId(10L);
        request.setFullName("BS. A");
        request.setEmail("taken@clinic.com");

        when(doctorRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(doctorRepository.existsByEmailIgnoreCaseAndIdNot("taken@clinic.com", 1L)).thenReturn(true);

        assertThrows(ConflictException.class, () -> doctorService.updateDoctor(1L, request));
    }

    @Test
    void deleteDoctor_throwsConflictWhenWorkSchedulesExist() {
        Specialty specialty = createSpecialty();
        Doctor existing = new Doctor();
        existing.setId(1L);
        existing.setSpecialty(specialty);

        when(doctorRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(workScheduleRepository.existsByDoctorId(1L)).thenReturn(true);

        assertThrows(ConflictException.class, () -> doctorService.deleteDoctor(1L));
        verify(doctorRepository, never()).delete(any());
    }

    @Test
    void getDoctorsBySpecialty_throwsNotFoundWhenSpecialtyMissing() {
        when(specialtyRepository.existsById(999L)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> doctorService.getDoctorsBySpecialty(999L, null));
    }

    @Test
    void getDoctorsBySpecialty_returnsFilteredDoctors() {
        Specialty specialty = createSpecialty();
        Doctor doc = new Doctor();
        doc.setId(2L);
        doc.setFullName("BS. B");
        doc.setEmail("b@clinic.com");
        doc.setStatus("ACTIVE");
        doc.setSpecialty(specialty);

        when(specialtyRepository.existsById(10L)).thenReturn(true);
        when(doctorRepository.findBySpecialtyIdAndStatusIgnoreCase(10L, "ACTIVE")).thenReturn(List.of(doc));

        List<DoctorResponse> list = doctorService.getDoctorsBySpecialty(10L, "ACTIVE");
        assertEquals(1, list.size());
        assertEquals("BS. B", list.get(0).getFullName());
    }
}
