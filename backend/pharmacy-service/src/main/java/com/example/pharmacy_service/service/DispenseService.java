package com.example.pharmacy_service.service;

import com.example.pharmacy_service.client.MedicalServiceClient;
import com.example.pharmacy_service.dto.DispenseRecordResponse;
import com.example.pharmacy_service.dto.DispenseRequest;
import com.example.pharmacy_service.dto.MedicalPrescriptionResponse;
import com.example.pharmacy_service.entity.DispenseRecord;
import com.example.pharmacy_service.entity.Inventory;
import com.example.pharmacy_service.entity.Medicine;
import com.example.pharmacy_service.exception.BadRequestException;
import com.example.pharmacy_service.exception.ConflictException;
import com.example.pharmacy_service.exception.DownstreamServiceException;
import com.example.pharmacy_service.exception.ResourceNotFoundException;
import com.example.pharmacy_service.repository.DispenseRecordRepository;
import com.example.pharmacy_service.repository.InventoryRepository;
import com.example.pharmacy_service.repository.MedicineRepository;
import feign.FeignException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
@Transactional
public class DispenseService {

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_DISPENSED = "DISPENSED";

    private final DispenseRecordRepository dispenseRecordRepository;
    private final MedicineRepository medicineRepository;
    private final InventoryRepository inventoryRepository;
    private final MedicalServiceClient medicalServiceClient;

    public DispenseService(
            DispenseRecordRepository dispenseRecordRepository,
            MedicineRepository medicineRepository,
            InventoryRepository inventoryRepository,
            MedicalServiceClient medicalServiceClient) {
        this.dispenseRecordRepository = dispenseRecordRepository;
        this.medicineRepository = medicineRepository;
        this.inventoryRepository = inventoryRepository;
        this.medicalServiceClient = medicalServiceClient;
    }

    /** Lấy toàn bộ lịch sử xuất thuốc. */
    @Transactional(readOnly = true)
    public List<DispenseRecordResponse> getAllDispenseRecords() {
        return dispenseRecordRepository.findAllByOrderByDispensedAtDescIdDesc()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy lịch sử xuất thuốc theo mã đơn thuốc. */
    @Transactional(readOnly = true)
    public List<DispenseRecordResponse> getDispenseRecordsByPrescription(Long prescriptionId) {
        return dispenseRecordRepository.findByPrescriptionIdOrderByIdAsc(prescriptionId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Xuất thuốc theo danh sách chỉ định thủ công (vẫn khóa kho và chống xuất trùng đơn). */
    public List<DispenseRecordResponse> dispenseManual(DispenseRequest request) {
        Map<Long, Integer> aggregatedItems = new TreeMap<>();
        for (DispenseRequest.DispenseItemRequest item : request.getItems()) {
            aggregatedItems.merge(item.getMedicineId(), item.getQuantity(), Integer::sum);
        }
        return executeDispense(request.getPrescriptionId(), aggregatedItems);
    }

    /** Cấp phát thuốc tự động theo đơn thuốc từ Medical Service qua OpenFeign. */
    public List<DispenseRecordResponse> dispenseByPrescription(Long prescriptionId) {
        if (dispenseRecordRepository.existsByPrescriptionIdAndStatusIgnoreCase(prescriptionId, STATUS_DISPENSED)) {
            throw new ConflictException("Đơn thuốc ID " + prescriptionId + " đã được cấp phát trước đó");
        }

        MedicalPrescriptionResponse prescription = fetchPrescriptionOrThrow(prescriptionId);
        if (STATUS_DISPENSED.equalsIgnoreCase(prescription.getStatus())) {
            throw new ConflictException("Đơn thuốc ID " + prescriptionId + " đã ở trạng thái DISPENSED");
        }
        if ("CANCELLED".equalsIgnoreCase(prescription.getStatus())) {
            throw new BadRequestException("Đơn thuốc ID " + prescriptionId + " đã bị hủy, không thể cấp phát");
        }
        if (prescription.getDetails() == null || prescription.getDetails().isEmpty()) {
            throw new BadRequestException("Đơn thuốc ID " + prescriptionId + " không có chi tiết thuốc để cấp phát");
        }

        Map<Long, Integer> aggregatedItems = new TreeMap<>();
        for (MedicalPrescriptionResponse.DetailItem detail : prescription.getDetails()) {
            if (detail.getMedicineId() == null || detail.getQuantity() == null || detail.getQuantity() <= 0) {
                throw new BadRequestException("Chi tiết đơn thuốc có dữ liệu medicineId hoặc quantity không hợp lệ");
            }
            aggregatedItems.merge(detail.getMedicineId(), detail.getQuantity(), Integer::sum);
        }

        List<DispenseRecordResponse> responses = executeDispense(prescriptionId, aggregatedItems);

        // Đồng bộ trạng thái đơn thuốc bên Medical Service; nếu thất bại sẽ rollback giao dịch xuất kho
        try {
            medicalServiceClient.updatePrescriptionStatus(prescriptionId, Map.of("status", STATUS_DISPENSED));
        } catch (FeignException ex) {
            throw new DownstreamServiceException(
                    "Xuất kho thất bại do không cập nhật được trạng thái đơn thuốc tại Medical Service: " + ex.getMessage());
        }

        return responses;
    }

    private List<DispenseRecordResponse> executeDispense(Long prescriptionId, Map<Long, Integer> orderedItems) {
        if (orderedItems.isEmpty()) {
            throw new BadRequestException("Danh sách thuốc cấp phát không được trống");
        }

        // Thuốc được khóa theo thứ tự ID tăng dần (TreeMap) để tránh deadlock khi nhiều đơn chạy đồng thời
        List<DispensePlan> plans = new ArrayList<>();
        for (Map.Entry<Long, Integer> entry : orderedItems.entrySet()) {
            Long medicineId = entry.getKey();
            int requiredQty = entry.getValue();

            Medicine medicine = medicineRepository.findByIdForUpdate(medicineId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thuốc ID: " + medicineId));

            if (!STATUS_ACTIVE.equalsIgnoreCase(medicine.getStatus())) {
                throw new BadRequestException("Thuốc '" + medicine.getMedicineName() + "' đã ngừng kinh doanh");
            }
            if (medicine.getExpiryDate() != null && medicine.getExpiryDate().isBefore(LocalDate.now())) {
                throw new BadRequestException("Thuốc '" + medicine.getMedicineName() + "' đã hết hạn sử dụng");
            }
            if (dispenseRecordRepository.existsByPrescriptionIdAndMedicineIdAndStatusIgnoreCase(
                    prescriptionId, medicineId, STATUS_DISPENSED)) {
                throw new ConflictException("Thuốc ID " + medicineId + " trong đơn " + prescriptionId + " đã được cấp phát trước đó");
            }

            List<Inventory> inventories = inventoryRepository.findByMedicineIdForUpdate(medicineId);
            int availableQty = inventories.stream()
                    .mapToInt(inv -> inv.getQuantity() != null ? inv.getQuantity() : 0)
                    .sum();

            if (availableQty < requiredQty) {
                throw new BadRequestException("Số lượng tồn kho của thuốc '" + medicine.getMedicineName()
                        + "' không đủ (hiện có: " + availableQty + ", yêu cầu: " + requiredQty + ")");
            }

            plans.add(new DispensePlan(medicine, inventories, requiredQty));
        }

        LocalDateTime now = LocalDateTime.now();
        List<DispenseRecordResponse> savedResponses = new ArrayList<>();

        for (DispensePlan plan : plans) {
            int remainingToDeduct = plan.requiredQuantity();
            for (Inventory inv : plan.inventories()) {
                if (remainingToDeduct == 0) {
                    break;
                }
                int currentStock = inv.getQuantity() != null ? inv.getQuantity() : 0;
                if (currentStock <= 0) {
                    continue;
                }
                int deduct = Math.min(currentStock, remainingToDeduct);
                inv.setQuantity(currentStock - deduct);
                inventoryRepository.save(inv);
                remainingToDeduct -= deduct;
            }

            BigDecimal unitPrice = plan.medicine().getPrice();
            BigDecimal totalPrice = unitPrice.multiply(BigDecimal.valueOf(plan.requiredQuantity()));

            DispenseRecord record = new DispenseRecord();
            record.setPrescriptionId(prescriptionId);
            record.setMedicine(plan.medicine());
            record.setQuantity(plan.requiredQuantity());
            record.setUnitPrice(unitPrice);
            record.setTotalPrice(totalPrice);
            record.setDispensedAt(now);
            record.setStatus(STATUS_DISPENSED);

            savedResponses.add(convertToResponse(dispenseRecordRepository.save(record)));
        }

        return savedResponses;
    }

    private MedicalPrescriptionResponse fetchPrescriptionOrThrow(Long prescriptionId) {
        try {
            return medicalServiceClient.getPrescriptionById(prescriptionId);
        } catch (FeignException.NotFound ex) {
            throw new ResourceNotFoundException("Không tìm thấy đơn thuốc ID " + prescriptionId + " tại Medical Service");
        } catch (FeignException ex) {
            throw new DownstreamServiceException(
                    "Không thể kết nối Medical Service để kiểm tra đơn thuốc ID " + prescriptionId);
        }
    }

    private DispenseRecordResponse convertToResponse(DispenseRecord record) {
        DispenseRecordResponse response = new DispenseRecordResponse();
        response.setId(record.getId());
        response.setPrescriptionId(record.getPrescriptionId());
        response.setMedicineId(record.getMedicine().getId());
        response.setMedicineCode(record.getMedicine().getMedicineCode());
        response.setMedicineName(record.getMedicine().getMedicineName());
        response.setUnit(record.getMedicine().getUnit());
        response.setQuantity(record.getQuantity());
        response.setUnitPrice(record.getUnitPrice());
        response.setTotalPrice(record.getTotalPrice());
        response.setDispensedAt(record.getDispensedAt());
        response.setStatus(record.getStatus());
        response.setCreatedAt(record.getCreatedAt());
        return response;
    }

    private record DispensePlan(Medicine medicine, List<Inventory> inventories, int requiredQuantity) {
    }
}
