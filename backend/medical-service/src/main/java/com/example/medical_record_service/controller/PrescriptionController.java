
package com.example.medical_record_service.controller;

import com.example.medical_record_service.dto.PrescriptionRequest;
import com.example.medical_record_service.entity.Prescription;
import com.example.medical_record_service.service.PrescriptionService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/medical")
public class PrescriptionController {

    private final PrescriptionService service;

    public PrescriptionController(PrescriptionService service) {
        this.service = service;
    }

    // Tạo đơn thuốc
    @PostMapping("/prescriptions")
    public ResponseEntity<Prescription> create(
        @Valid @RequestBody PrescriptionRequest request
    ) {

        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.create(request));
    }

    // Lấy đơn thuốc theo hồ sơ khám
    @GetMapping("/records/{recordId}/prescriptions")
    public ResponseEntity<List<Prescription>> findByRecord(
        @PathVariable Long recordId
    ) {

        return ResponseEntity.ok(service.findByRecord(recordId));
    }

    // Lấy đơn thuốc theo ID
    @GetMapping("/prescriptions/{id}")
    public ResponseEntity<Prescription> findById(
        @PathVariable Long id
    ) {

        return ResponseEntity.ok(service.findById(id));
    }

    // Cập nhật trạng thái đơn thuốc (hỗ trợ cả PATCH và PUT cho OpenFeign)
    @RequestMapping(value = "/prescriptions/{id}/status", method = {RequestMethod.PATCH, RequestMethod.PUT})
    public ResponseEntity<Prescription> updateStatus(
        @PathVariable Long id,
        @RequestBody Map<String, String> body
    ) {

        return ResponseEntity.ok(
            service.updateStatus(id, body.get("status"))
        );
    }
}
