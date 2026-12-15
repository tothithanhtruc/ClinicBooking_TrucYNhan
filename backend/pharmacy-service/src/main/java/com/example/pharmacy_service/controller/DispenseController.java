package com.example.pharmacy_service.controller;

import com.example.pharmacy_service.dto.DispenseRecordResponse;
import com.example.pharmacy_service.dto.DispenseRequest;
import com.example.pharmacy_service.service.DispenseService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pharmacy/dispense")
public class DispenseController {

    private final DispenseService dispenseService;

    public DispenseController(DispenseService dispenseService) {
        this.dispenseService = dispenseService;
    }

    // Xem toàn bộ lịch sử xuất thuốc
    @GetMapping
    public ResponseEntity<List<DispenseRecordResponse>> getAllDispenseRecords() {
        return ResponseEntity.ok(dispenseService.getAllDispenseRecords());
    }

    // Xem lịch sử xuất thuốc theo đơn thuốc
    @GetMapping("/prescription/{prescriptionId}")
    public ResponseEntity<List<DispenseRecordResponse>> getByPrescription(@PathVariable Long prescriptionId) {
        return ResponseEntity.ok(dispenseService.getDispenseRecordsByPrescription(prescriptionId));
    }

    // Xuất thuốc theo danh sách gửi lên
    @PostMapping
    public ResponseEntity<List<DispenseRecordResponse>> dispenseManual(@Valid @RequestBody DispenseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(dispenseService.dispenseManual(request));
    }

    // Cấp phát thuốc tự động theo đơn thuốc từ Medical Service (OpenFeign)
    @PostMapping("/prescription/{prescriptionId}")
    public ResponseEntity<List<DispenseRecordResponse>> dispenseByPrescription(@PathVariable Long prescriptionId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(dispenseService.dispenseByPrescription(prescriptionId));
    }
}
