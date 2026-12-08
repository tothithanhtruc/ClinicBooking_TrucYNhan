package com.example.clinic_service.controller;

import com.example.clinic_service.dto.SpecialtyRequest;
import com.example.clinic_service.dto.SpecialtyResponse;
import com.example.clinic_service.service.SpecialtyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/clinic/specialties")
public class SpecialtyController {

    private final SpecialtyService specialtyService;

    public SpecialtyController(SpecialtyService specialtyService) {
        this.specialtyService = specialtyService;
    }

    // 1. Lấy danh sách chuyên khoa (hỗ trợ lọc theo status)
    @GetMapping
    public ResponseEntity<List<SpecialtyResponse>> getAllSpecialties(
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(specialtyService.getAllSpecialties(status));
    }

    // 2. Xem chi tiết chuyên khoa theo ID
    @GetMapping("/{id}")
    public ResponseEntity<SpecialtyResponse> getSpecialtyById(
            @PathVariable Long id) {
        return ResponseEntity.ok(specialtyService.getSpecialtyById(id));
    }

    // 3. Xem chi tiết chuyên khoa theo mã code
    @GetMapping("/code/{code}")
    public ResponseEntity<SpecialtyResponse> getSpecialtyByCode(
            @PathVariable String code) {
        return ResponseEntity.ok(specialtyService.getSpecialtyByCode(code));
    }

    // 4. Thêm chuyên khoa
    @PostMapping
    public ResponseEntity<SpecialtyResponse> createSpecialty(
            @Valid @RequestBody SpecialtyRequest request) {
        SpecialtyResponse result = specialtyService.createSpecialty(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    // 5. Cập nhật chuyên khoa
    @PutMapping("/{id}")
    public ResponseEntity<SpecialtyResponse> updateSpecialty(
            @PathVariable Long id,
            @Valid @RequestBody SpecialtyRequest request) {
        return ResponseEntity.ok(specialtyService.updateSpecialty(id, request));
    }

    // 6. Xóa chuyên khoa
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSpecialty(
            @PathVariable Long id) {
        specialtyService.deleteSpecialty(id);
        return ResponseEntity.noContent().build();
    }
}
