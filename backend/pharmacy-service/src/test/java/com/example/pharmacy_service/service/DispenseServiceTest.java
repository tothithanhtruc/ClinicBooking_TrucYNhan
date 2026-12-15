package com.example.pharmacy_service.service;

import com.example.pharmacy_service.client.MedicalServiceClient;
import com.example.pharmacy_service.dto.DispenseRecordResponse;
import com.example.pharmacy_service.dto.DispenseRequest;
import com.example.pharmacy_service.entity.DispenseRecord;
import com.example.pharmacy_service.entity.Inventory;
import com.example.pharmacy_service.entity.Medicine;
import com.example.pharmacy_service.exception.BadRequestException;
import com.example.pharmacy_service.exception.ConflictException;
import com.example.pharmacy_service.repository.DispenseRecordRepository;
import com.example.pharmacy_service.repository.InventoryRepository;
import com.example.pharmacy_service.repository.MedicineRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DispenseServiceTest {

    @Mock
    private DispenseRecordRepository dispenseRecordRepository;

    @Mock
    private MedicineRepository medicineRepository;

    @Mock
    private InventoryRepository inventoryRepository;

    @Mock
    private MedicalServiceClient medicalServiceClient;

    @InjectMocks
    private DispenseService dispenseService;

    private Medicine sampleMedicine() {
        Medicine m = new Medicine();
        m.setId(1L);
        m.setMedicineCode("PARA500");
        m.setMedicineName("Paracetamol 500mg");
        m.setUnit("Viên");
        m.setPrice(new BigDecimal("2000.00"));
        m.setExpiryDate(LocalDate.now().plusMonths(6));
        m.setStatus("ACTIVE");
        return m;
    }

    @Test
    void dispenseManual_succeedsAndDeductsInventory() {
        Medicine med = sampleMedicine();
        Inventory inv = new Inventory();
        inv.setId(10L);
        inv.setMedicine(med);
        inv.setQuantity(20);
        inv.setMinimumQuantity(5);

        DispenseRequest.DispenseItemRequest item = new DispenseRequest.DispenseItemRequest();
        item.setMedicineId(1L);
        item.setQuantity(6);

        DispenseRequest request = new DispenseRequest();
        request.setPrescriptionId(100L);
        request.setItems(List.of(item));

        when(medicineRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(med));
        when(dispenseRecordRepository.existsByPrescriptionIdAndMedicineIdAndStatusIgnoreCase(100L, 1L, "DISPENSED"))
                .thenReturn(false);
        when(inventoryRepository.findByMedicineIdForUpdate(1L)).thenReturn(List.of(inv));
        when(dispenseRecordRepository.save(any(DispenseRecord.class))).thenAnswer(i -> {
            DispenseRecord r = i.getArgument(0);
            r.setId(1L);
            return r;
        });

        List<DispenseRecordResponse> result = dispenseService.dispenseManual(request);

        assertEquals(1, result.size());
        assertEquals(14, inv.getQuantity());
        assertEquals(new BigDecimal("12000.00"), result.get(0).getTotalPrice());
        assertEquals("DISPENSED", result.get(0).getStatus());
    }

    @Test
    void dispenseManual_rejectsWhenExceedingStock() {
        Medicine med = sampleMedicine();
        Inventory inv = new Inventory();
        inv.setId(10L);
        inv.setMedicine(med);
        inv.setQuantity(5);

        DispenseRequest.DispenseItemRequest item = new DispenseRequest.DispenseItemRequest();
        item.setMedicineId(1L);
        item.setQuantity(10);

        DispenseRequest request = new DispenseRequest();
        request.setPrescriptionId(101L);
        request.setItems(List.of(item));

        when(medicineRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(med));
        when(dispenseRecordRepository.existsByPrescriptionIdAndMedicineIdAndStatusIgnoreCase(101L, 1L, "DISPENSED"))
                .thenReturn(false);
        when(inventoryRepository.findByMedicineIdForUpdate(1L)).thenReturn(List.of(inv));

        assertThrows(BadRequestException.class, () -> dispenseService.dispenseManual(request));
        verify(dispenseRecordRepository, never()).save(any());
        assertEquals(5, inv.getQuantity());
    }

    @Test
    void dispenseManual_rejectsDuplicateDispenseForSamePrescriptionAndMedicine() {
        Medicine med = sampleMedicine();

        DispenseRequest.DispenseItemRequest item = new DispenseRequest.DispenseItemRequest();
        item.setMedicineId(1L);
        item.setQuantity(2);

        DispenseRequest request = new DispenseRequest();
        request.setPrescriptionId(102L);
        request.setItems(List.of(item));

        when(medicineRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(med));
        when(dispenseRecordRepository.existsByPrescriptionIdAndMedicineIdAndStatusIgnoreCase(102L, 1L, "DISPENSED"))
                .thenReturn(true);

        assertThrows(ConflictException.class, () -> dispenseService.dispenseManual(request));
        verify(inventoryRepository, never()).save(any());
    }
}
