package com.example.pharmacy_service.controller;

import com.example.pharmacy_service.dto.MedicineRequest;
import com.example.pharmacy_service.dto.MedicineResponse;
import com.example.pharmacy_service.service.MedicineService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pharmacy/medicines")
public class MedicineController {

    private final MedicineService medicineService;

    public MedicineController(MedicineService medicineService) {
        this.medicineService = medicineService;
    }

    // Lấy danh sách hoặc tìm kiếm thuốc
    @GetMapping
    public ResponseEntity<List<MedicineResponse>> getMedicines(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(medicineService.getMedicines(keyword, status));
    }

    // Xem chi tiết thuốc
    @GetMapping("/{id}")
    public ResponseEntity<MedicineResponse> getMedicineById(@PathVariable Long id) {
        return ResponseEntity.ok(medicineService.getMedicineById(id));
    }

    // Thêm thuốc mới
    @PostMapping
    public ResponseEntity<MedicineResponse> createMedicine(@Valid @RequestBody MedicineRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(medicineService.createMedicine(request));
    }

    // Cập nhật thông tin thuốc
    @PutMapping("/{id}")
    public ResponseEntity<MedicineResponse> updateMedicine(
            @PathVariable Long id,
            @Valid @RequestBody MedicineRequest request) {
        return ResponseEntity.ok(medicineService.updateMedicine(id, request));
    }

    // Xóa mềm / ngừng kinh doanh thuốc
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivateMedicine(@PathVariable Long id) {
        medicineService.deactivateMedicine(id);
        return ResponseEntity.noContent().build();
    }
}
