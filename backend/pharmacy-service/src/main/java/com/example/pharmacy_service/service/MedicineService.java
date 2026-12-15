package com.example.pharmacy_service.service;

import com.example.pharmacy_service.dto.MedicineRequest;
import com.example.pharmacy_service.dto.MedicineResponse;
import com.example.pharmacy_service.entity.Inventory;
import com.example.pharmacy_service.entity.Medicine;
import com.example.pharmacy_service.exception.ConflictException;
import com.example.pharmacy_service.exception.ResourceNotFoundException;
import com.example.pharmacy_service.repository.InventoryRepository;
import com.example.pharmacy_service.repository.MedicineRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
@Transactional
public class MedicineService {

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_INACTIVE = "INACTIVE";

    private final MedicineRepository medicineRepository;
    private final InventoryRepository inventoryRepository;

    public MedicineService(MedicineRepository medicineRepository, InventoryRepository inventoryRepository) {
        this.medicineRepository = medicineRepository;
        this.inventoryRepository = inventoryRepository;
    }

    /** Lấy danh sách hoặc tìm kiếm thuốc theo mã, tên, nhà sản xuất và trạng thái. */
    @Transactional(readOnly = true)
    public List<MedicineResponse> getMedicines(String keyword, String status) {
        String normalizedKeyword = StringUtils.hasText(keyword) ? keyword.trim() : null;
        String normalizedStatus = StringUtils.hasText(status) ? status.trim().toUpperCase() : null;
        return medicineRepository.searchMedicines(normalizedKeyword, normalizedStatus)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy chi tiết thuốc theo ID. */
    @Transactional(readOnly = true)
    public MedicineResponse getMedicineById(Long id) {
        return convertToResponse(findMedicineOrThrow(id));
    }

    /** Thêm mới thuốc (tự động khởi tạo bản ghi kho mặc định quantity = 0). */
    public MedicineResponse createMedicine(MedicineRequest request) {
        String normalizedCode = request.getMedicineCode().trim().toUpperCase();
        if (medicineRepository.existsByMedicineCodeIgnoreCase(normalizedCode)) {
            throw new ConflictException("Mã thuốc đã tồn tại: " + normalizedCode);
        }

        Medicine medicine = new Medicine();
        applyRequest(medicine, request, normalizedCode, STATUS_ACTIVE);
        Medicine saved = medicineRepository.save(medicine);

        Inventory defaultInventory = new Inventory();
        defaultInventory.setMedicine(saved);
        defaultInventory.setQuantity(0);
        defaultInventory.setMinimumQuantity(10);
        inventoryRepository.save(defaultInventory);

        return convertToResponse(saved);
    }

    /** Cập nhật thông tin thuốc. */
    public MedicineResponse updateMedicine(Long id, MedicineRequest request) {
        Medicine medicine = findMedicineOrThrow(id);
        String normalizedCode = request.getMedicineCode().trim().toUpperCase();

        if (medicineRepository.existsByMedicineCodeIgnoreCaseAndIdNot(normalizedCode, id)) {
            throw new ConflictException("Mã thuốc đã tồn tại: " + normalizedCode);
        }

        String fallbackStatus = StringUtils.hasText(medicine.getStatus()) ? medicine.getStatus() : STATUS_ACTIVE;
        applyRequest(medicine, request, normalizedCode, fallbackStatus);
        return convertToResponse(medicineRepository.save(medicine));
    }

    /** Xóa mềm / ngừng kinh doanh thuốc. */
    public void deactivateMedicine(Long id) {
        Medicine medicine = findMedicineOrThrow(id);
        medicine.setStatus(STATUS_INACTIVE);
        medicineRepository.save(medicine);
    }

    private Medicine findMedicineOrThrow(Long id) {
        return medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thuốc ID: " + id));
    }

    private void applyRequest(Medicine medicine, MedicineRequest request, String normalizedCode, String fallbackStatus) {
        medicine.setMedicineCode(normalizedCode);
        medicine.setMedicineName(request.getMedicineName().trim());
        medicine.setDescription(StringUtils.hasText(request.getDescription()) ? request.getDescription().trim() : null);
        medicine.setUnit(request.getUnit().trim());
        medicine.setManufacturer(StringUtils.hasText(request.getManufacturer()) ? request.getManufacturer().trim() : null);
        medicine.setPrice(request.getPrice());
        medicine.setExpiryDate(request.getExpiryDate());
        medicine.setStatus(StringUtils.hasText(request.getStatus())
                ? request.getStatus().trim().toUpperCase()
                : fallbackStatus);
    }

    private MedicineResponse convertToResponse(Medicine medicine) {
        int totalStock = inventoryRepository.findByMedicineIdOrderByIdAsc(medicine.getId())
                .stream()
                .mapToInt(inv -> inv.getQuantity() != null ? inv.getQuantity() : 0)
                .sum();

        MedicineResponse response = new MedicineResponse();
        response.setId(medicine.getId());
        response.setMedicineCode(medicine.getMedicineCode());
        response.setMedicineName(medicine.getMedicineName());
        response.setDescription(medicine.getDescription());
        response.setUnit(medicine.getUnit());
        response.setManufacturer(medicine.getManufacturer());
        response.setPrice(medicine.getPrice());
        response.setExpiryDate(medicine.getExpiryDate());
        response.setStatus(medicine.getStatus());
        response.setTotalStock(totalStock);
        response.setCreatedAt(medicine.getCreatedAt());
        response.setUpdatedAt(medicine.getUpdatedAt());
        return response;
    }
}
