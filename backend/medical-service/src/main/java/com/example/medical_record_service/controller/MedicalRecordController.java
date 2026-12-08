
package com.example.medical_record_service.controller;

import com.example.medical_record_service.dto.MedicalRecordRequest;
import com.example.medical_record_service.entity.MedicalRecord;
import com.example.medical_record_service.service.MedicalRecordService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;

import java.util.List;

@RestController
@RequestMapping("/api/medical/records")
public class MedicalRecordController {

    private final MedicalRecordService service;

    public MedicalRecordController(MedicalRecordService service) {
        this.service = service;
    }

    // Tạo hồ sơ
    @PostMapping
    public ResponseEntity<MedicalRecord> create(
        @Valid @RequestBody MedicalRecordRequest request
    ) {

        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.create(request));
    }

    // Lấy tất cả hồ sơ
    @GetMapping
    public ResponseEntity<List<MedicalRecord>> findAll() {

        return ResponseEntity.ok(service.findAll());
    }

    // Lấy hồ sơ theo ID
    @GetMapping("/{id}")
    public ResponseEntity<MedicalRecord> findById(
        @PathVariable Long id
    ) {

        return ResponseEntity.ok(service.findById(id));
    }

    // Lấy hồ sơ theo bệnh nhân
    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<MedicalRecord>> findByPatient(
        @PathVariable Long patientId
    ) {

        return ResponseEntity.ok(service.findByPatient(patientId));
    }

    // Cập nhật hồ sơ
    @PutMapping("/{id}")
    public ResponseEntity<MedicalRecord> update(
        @PathVariable Long id,
        @Valid @RequestBody MedicalRecordRequest request
    ) {

        return ResponseEntity.ok(service.update(id, request));
    }

    // Xóa hồ sơ
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
        @PathVariable Long id
    ) {

        service.delete(id);

        return ResponseEntity.noContent().build();
    }
}
