package com.example.clinic_service.controller;

import com.example.clinic_service.dto.DoctorRequest;
import com.example.clinic_service.dto.DoctorResponse;
import com.example.clinic_service.service.DoctorService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/clinic/doctors")
public class DoctorController {

    private final DoctorService doctorService;

    public DoctorController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    // Lấy danh sách bác sĩ (có thể lọc theo specialtyId và/hoặc status)
    @GetMapping
    public ResponseEntity<List<DoctorResponse>> getAllDoctors(
            @RequestParam(required = false) Long specialtyId,
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(doctorService.getAllDoctors(specialtyId, status));
    }

    // Lấy danh sách bác sĩ theo chuyên khoa
    @GetMapping("/specialty/{specialtyId}")
    public ResponseEntity<List<DoctorResponse>> getDoctorsBySpecialty(
            @PathVariable Long specialtyId,
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(doctorService.getDoctorsBySpecialty(specialtyId, status));
    }

    // Lấy bác sĩ theo userId
    @GetMapping("/user/{userId}")
    public ResponseEntity<DoctorResponse> getDoctorByUserId(
            @PathVariable Long userId) {
        return ResponseEntity.ok(doctorService.getDoctorByUserId(userId));
    }

    // Lấy bác sĩ theo ID
    @GetMapping("/{id}")
    public ResponseEntity<DoctorResponse> getDoctorById(
            @PathVariable Long id) {
        return ResponseEntity.ok(doctorService.getDoctorById(id));
    }

    // Thêm bác sĩ
    @PostMapping
    public ResponseEntity<DoctorResponse> createDoctor(
            @Valid @RequestBody DoctorRequest request) {
        DoctorResponse response = doctorService.createDoctor(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Cập nhật bác sĩ
    @PutMapping("/{id}")
    public ResponseEntity<DoctorResponse> updateDoctor(
            @PathVariable Long id,
            @Valid @RequestBody DoctorRequest request) {
        return ResponseEntity.ok(doctorService.updateDoctor(id, request));
    }

    // Xóa bác sĩ
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDoctor(
            @PathVariable Long id) {
        doctorService.deleteDoctor(id);
        return ResponseEntity.noContent().build();
    }
}
