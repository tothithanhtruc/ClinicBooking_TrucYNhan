package com.example.clinic_service.service;

import com.example.clinic_service.dto.SpecialtyRequest;
import com.example.clinic_service.dto.SpecialtyResponse;
import com.example.clinic_service.entity.Specialty;
import com.example.clinic_service.exception.ConflictException;
import com.example.clinic_service.exception.ResourceNotFoundException;
import com.example.clinic_service.repository.DoctorRepository;
import com.example.clinic_service.repository.SpecialtyRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SpecialtyServiceTest {

    @Mock
    private SpecialtyRepository specialtyRepository;

    @Mock
    private DoctorRepository doctorRepository;

    @InjectMocks
    private SpecialtyService specialtyService;

    @Test
    void createSpecialty_normalizesCodeAndDefaultsStatus() {
        SpecialtyRequest request = new SpecialtyRequest();
        request.setCode(" cardio ");
        request.setName(" Tim mạch ");
        request.setStatus("   ");

        when(specialtyRepository.existsByCodeIgnoreCase("CARDIO")).thenReturn(false);
        when(specialtyRepository.save(any(Specialty.class))).thenAnswer(inv -> {
            Specialty s = inv.getArgument(0);
            s.setId(1L);
            return s;
        });

        SpecialtyResponse response = specialtyService.createSpecialty(request);

        assertEquals(1L, response.getId());
        assertEquals("CARDIO", response.getCode());
        assertEquals("Tim mạch", response.getName());
        assertEquals("ACTIVE", response.getStatus());
    }

    @Test
    void createSpecialty_throwsConflictWhenDuplicateCode() {
        SpecialtyRequest request = new SpecialtyRequest();
        request.setCode("CARDIO");
        request.setName("Tim mạch");

        when(specialtyRepository.existsByCodeIgnoreCase("CARDIO")).thenReturn(true);

        assertThrows(ConflictException.class, () -> specialtyService.createSpecialty(request));
        verify(specialtyRepository, never()).save(any());
    }

    @Test
    void updateSpecialty_allowsSameCodeDifferentCaseAndKeepsFallbackStatus() {
        Specialty existing = new Specialty();
        existing.setId(1L);
        existing.setCode("CARDIO");
        existing.setName("Tim mạch");
        existing.setStatus("INACTIVE");

        SpecialtyRequest request = new SpecialtyRequest();
        request.setCode("cardio");
        request.setName("Tim mạch can thiệp");
        request.setStatus(null);

        when(specialtyRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(specialtyRepository.existsByCodeIgnoreCaseAndIdNot("CARDIO", 1L)).thenReturn(false);
        when(specialtyRepository.save(any(Specialty.class))).thenAnswer(inv -> inv.getArgument(0));

        SpecialtyResponse response = specialtyService.updateSpecialty(1L, request);

        assertEquals("CARDIO", response.getCode());
        assertEquals("Tim mạch can thiệp", response.getName());
        assertEquals("INACTIVE", response.getStatus());
    }

    @Test
    void deleteSpecialty_throwsConflictWhenDoctorsExist() {
        Specialty existing = new Specialty();
        existing.setId(1L);
        when(specialtyRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(doctorRepository.existsBySpecialtyId(1L)).thenReturn(true);

        assertThrows(ConflictException.class, () -> specialtyService.deleteSpecialty(1L));
        verify(specialtyRepository, never()).delete(any());
    }

    @Test
    void getSpecialtyById_throwsNotFound() {
        when(specialtyRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> specialtyService.getSpecialtyById(99L));
    }

    @Test
    void getAllSpecialties_filtersByStatusWhenProvided() {
        Specialty s = new Specialty();
        s.setId(1L);
        s.setCode("DERM");
        s.setName("Da liễu");
        s.setStatus("ACTIVE");

        when(specialtyRepository.findByStatusIgnoreCase("ACTIVE")).thenReturn(List.of(s));

        List<SpecialtyResponse> result = specialtyService.getAllSpecialties(" active ");
        assertEquals(1, result.size());
        assertEquals("DERM", result.get(0).getCode());
    }
}
