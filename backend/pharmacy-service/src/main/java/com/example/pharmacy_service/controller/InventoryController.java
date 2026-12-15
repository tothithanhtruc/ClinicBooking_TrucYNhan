package com.example.pharmacy_service.controller;

import com.example.pharmacy_service.dto.InventoryRequest;
import com.example.pharmacy_service.dto.InventoryResponse;
import com.example.pharmacy_service.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pharmacy/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    // Lấy toàn bộ tồn kho
    @GetMapping
    public ResponseEntity<List<InventoryResponse>> getAllInventories() {
        return ResponseEntity.ok(inventoryService.getAllInventories());
    }

    // Theo dõi thuốc sắp hết hàng
    @GetMapping("/low-stock")
    public ResponseEntity<List<InventoryResponse>> getLowStockInventories() {
        return ResponseEntity.ok(inventoryService.getLowStockInventories());
    }

    // Xem tồn kho theo thuốc
    @GetMapping("/medicine/{medicineId}")
    public ResponseEntity<List<InventoryResponse>> getInventoriesByMedicine(@PathVariable Long medicineId) {
        return ResponseEntity.ok(inventoryService.getInventoriesByMedicine(medicineId));
    }

    // Nhập kho thuốc (cộng dồn tồn kho)
    @PostMapping("/import")
    public ResponseEntity<InventoryResponse> importStock(@Valid @RequestBody InventoryRequest request) {
        return ResponseEntity.ok(inventoryService.importStock(request));
    }

    // Cập nhật trực tiếp số lượng kho
    @PutMapping("/{id}")
    public ResponseEntity<InventoryResponse> updateInventory(
            @PathVariable Long id,
            @Valid @RequestBody InventoryRequest request) {
        return ResponseEntity.ok(inventoryService.updateInventory(id, request));
    }
}
