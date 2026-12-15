package com.example.pharmacy_service.service;

import com.example.pharmacy_service.dto.InventoryRequest;
import com.example.pharmacy_service.dto.InventoryResponse;
import com.example.pharmacy_service.entity.Inventory;
import com.example.pharmacy_service.entity.Medicine;
import com.example.pharmacy_service.exception.BadRequestException;
import com.example.pharmacy_service.exception.ResourceNotFoundException;
import com.example.pharmacy_service.repository.InventoryRepository;
import com.example.pharmacy_service.repository.MedicineRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final MedicineRepository medicineRepository;

    public InventoryService(InventoryRepository inventoryRepository, MedicineRepository medicineRepository) {
        this.inventoryRepository = inventoryRepository;
        this.medicineRepository = medicineRepository;
    }

    /** Lấy toàn bộ danh sách tồn kho. */
    @Transactional(readOnly = true)
    public List<InventoryResponse> getAllInventories() {
        return inventoryRepository.findAll().stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy danh sách thuốc sắp hết hàng (tồn kho <= ngưỡng tối thiểu). */
    @Transactional(readOnly = true)
    public List<InventoryResponse> getLowStockInventories() {
        return inventoryRepository.findLowStockInventories().stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy thông tin kho theo medicineId. */
    @Transactional(readOnly = true)
    public List<InventoryResponse> getInventoriesByMedicine(Long medicineId) {
        if (!medicineRepository.existsById(medicineId)) {
            throw new ResourceNotFoundException("Không tìm thấy thuốc ID: " + medicineId);
        }
        return inventoryRepository.findByMedicineIdOrderByIdAsc(medicineId).stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Nhập kho thuốc (cộng dồn số lượng vào kho hiện có hoặc tạo mới bản ghi kho). */
    public InventoryResponse importStock(InventoryRequest request) {
        if (request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new BadRequestException("Số lượng nhập kho phải lớn hơn 0");
        }

        Medicine medicine = medicineRepository.findByIdForUpdate(request.getMedicineId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thuốc ID: " + request.getMedicineId()));
        if (!"ACTIVE".equalsIgnoreCase(medicine.getStatus())) {
            throw new BadRequestException("Không thể nhập kho cho thuốc đã ngừng kinh doanh");
        }

        List<Inventory> existingList = inventoryRepository.findByMedicineIdForUpdate(medicine.getId());
        Inventory inventory;
        if (existingList.isEmpty()) {
            inventory = new Inventory();
            inventory.setMedicine(medicine);
            inventory.setQuantity(request.getQuantity());
            inventory.setMinimumQuantity(request.getMinimumQuantity() != null ? request.getMinimumQuantity() : 10);
        } else {
            inventory = existingList.get(0);
            int currentQty = inventory.getQuantity() != null ? inventory.getQuantity() : 0;
            inventory.setQuantity(currentQty + request.getQuantity());
            if (request.getMinimumQuantity() != null) {
                inventory.setMinimumQuantity(request.getMinimumQuantity());
            }
        }

        return convertToResponse(inventoryRepository.save(inventory));
    }

    /** Cập nhật trực tiếp số lượng và ngưỡng cảnh báo cho bản ghi kho. */
    public InventoryResponse updateInventory(Long id, InventoryRequest request) {
        Inventory inventory = inventoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản ghi kho ID: " + id));

        if (!inventory.getMedicine().getId().equals(request.getMedicineId())) {
            Medicine newMedicine = medicineRepository.findByIdForUpdate(request.getMedicineId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thuốc ID: " + request.getMedicineId()));
            inventory.setMedicine(newMedicine);
        }

        inventory.setQuantity(request.getQuantity());
        if (request.getMinimumQuantity() != null) {
            inventory.setMinimumQuantity(request.getMinimumQuantity());
        }
        return convertToResponse(inventoryRepository.save(inventory));
    }

    private InventoryResponse convertToResponse(Inventory inventory) {
        int qty = inventory.getQuantity() != null ? inventory.getQuantity() : 0;
        int minQty = inventory.getMinimumQuantity() != null ? inventory.getMinimumQuantity() : 0;

        InventoryResponse response = new InventoryResponse();
        response.setId(inventory.getId());
        response.setMedicineId(inventory.getMedicine().getId());
        response.setMedicineCode(inventory.getMedicine().getMedicineCode());
        response.setMedicineName(inventory.getMedicine().getMedicineName());
        response.setUnit(inventory.getMedicine().getUnit());
        response.setQuantity(qty);
        response.setMinimumQuantity(minQty);
        response.setLowStock(qty <= minQty);
        response.setUpdatedAt(inventory.getUpdatedAt());
        return response;
    }
}
