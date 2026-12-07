
package com.example.clinic_service.controller;

import com.example.clinic_service.entity.Specialty;
import com.example.clinic_service.service.SpecialtyService;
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

    // 1. Lấy danh sách chuyên khoa
    @GetMapping
    public ResponseEntity<List<Specialty>> getAllSpecialties() {
        return ResponseEntity.ok(
                specialtyService.getAllSpecialties()
        );
    }

    // 2. Xem chi tiết chuyên khoa
    @GetMapping("/{id}")
    public ResponseEntity<Specialty> getSpecialtyById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                specialtyService.getSpecialtyById(id)
        );
    }

    // 3. Thêm chuyên khoa
    @PostMapping
    public ResponseEntity<Specialty> createSpecialty(
            @RequestBody Specialty specialty) {

        Specialty result = specialtyService.createSpecialty(specialty);

        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    // 4. Cập nhật chuyên khoa
    @PutMapping("/{id}")
    public ResponseEntity<Specialty> updateSpecialty(
            @PathVariable Long id,
            @RequestBody Specialty specialty) {

        return ResponseEntity.ok(
                specialtyService.updateSpecialty(id, specialty)
        );
    }

    // 5. Xóa chuyên khoa
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSpecialty(
            @PathVariable Long id) {

        specialtyService.deleteSpecialty(id);

        return ResponseEntity.noContent().build();
    }
}
