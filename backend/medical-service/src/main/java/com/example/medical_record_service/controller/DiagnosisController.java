
package com.example.medical_record_service.controller;

import com.example.medical_record_service.dto.DiagnosisRequest;
import com.example.medical_record_service.entity.Diagnosis;
import com.example.medical_record_service.service.DiagnosisService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;

import java.util.List;

@RestController
@RequestMapping("/api/medical")
public class DiagnosisController {

    private final DiagnosisService service;

    public DiagnosisController(DiagnosisService service) {
        this.service = service;
    }

    // Tạo chẩn đoán
    @PostMapping("/records/{recordId}/diagnoses")
    public ResponseEntity<Diagnosis> create(
        @PathVariable Long recordId,
        @Valid @RequestBody DiagnosisRequest request
    ) {

        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.create(recordId, request));
    }

    // Xem danh sách chẩn đoán
    @GetMapping("/records/{recordId}/diagnoses")
    public ResponseEntity<List<Diagnosis>> findByRecord(
        @PathVariable Long recordId
    ) {

        return ResponseEntity.ok(service.findByRecord(recordId));
    }
}
