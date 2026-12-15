package com.example.clinic_service.service;

import com.example.clinic_service.dto.PatientRequest;
import com.example.clinic_service.dto.PatientResponse;
import com.example.clinic_service.entity.Patient;
import com.example.clinic_service.exception.ConflictException;
import com.example.clinic_service.exception.ResourceNotFoundException;
import com.example.clinic_service.repository.PatientRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PatientServiceTest {

    @Mock
    private PatientRepository patientRepository;

    @InjectMocks
    private PatientService patientService;

    @Test
    void createPatient_normalizesAndSetsActive() {
        PatientRequest request = new PatientRequest();
        request.setFullName("  Trần Thị B  ");
        request.setDateOfBirth(LocalDate.of(1998, 5, 20));
        request.setGender("female");
        request.setPhone(" 0901234567 ");
        request.setEmail(" PatientB@Gmail.com ");
        request.setAddress(" TP.HCM ");

        when(patientRepository.existsByPhone("0901234567")).thenReturn(false);
        when(patientRepository.existsByEmailIgnoreCase("patientb@gmail.com")).thenReturn(false);
        when(patientRepository.save(any(Patient.class))).thenAnswer(inv -> {
            Patient p = inv.getArgument(0);
            p.setId(1L);
            return p;
        });

        PatientResponse response = patientService.createPatient(request);

        assertEquals(1L, response.getId());
        assertEquals("Trần Thị B", response.getFullName());
        assertEquals("FEMALE", response.getGender());
        assertEquals("0901234567", response.getPhone());
        assertEquals("patientb@gmail.com", response.getEmail());
        assertEquals("ACTIVE", response.getStatus());
    }

    @Test
    void createPatient_throwsConflictOnDuplicatePhone() {
        PatientRequest request = new PatientRequest();
        request.setFullName("Nguyễn Văn A");
        request.setPhone("0901234567");

        when(patientRepository.existsByPhone("0901234567")).thenReturn(true);

        assertThrows(ConflictException.class, () -> patientService.createPatient(request));
        verify(patientRepository, never()).save(any());
    }

    @Test
    void deactivatePatient_setsInactiveStatus() {
        Patient existing = new Patient();
        existing.setId(5L);
        existing.setFullName("Bệnh nhân X");
        existing.setPhone("0911222333");
        existing.setStatus("ACTIVE");

        when(patientRepository.findById(5L)).thenReturn(Optional.of(existing));

        patientService.deactivatePatient(5L);

        assertEquals("INACTIVE", existing.getStatus());
        verify(patientRepository).save(existing);
    }

    @Test
    void getPatientById_throwsNotFoundWhenMissing() {
        when(patientRepository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> patientService.getPatientById(99L));
    }

    @Test
    void getPatients_delegatesTrimmedKeywordAndStatus() {
        Patient p = new Patient();
        p.setId(1L);
        p.setFullName("Trần Thị B");
        p.setPhone("0901234567");
        p.setStatus("ACTIVE");

        when(patientRepository.searchPatients("Trần", "ACTIVE")).thenReturn(List.of(p));

        List<PatientResponse> result = patientService.getPatients(" Trần ", " active ");
        assertEquals(1, result.size());
        assertEquals("Trần Thị B", result.get(0).getFullName());
    }
}
