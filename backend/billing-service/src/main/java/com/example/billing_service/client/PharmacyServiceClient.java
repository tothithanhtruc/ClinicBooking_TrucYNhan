package com.example.billing_service.client;

import com.example.billing_service.dto.PharmacyDispenseDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(name = "pharmacy-service")
public interface PharmacyServiceClient {

    @GetMapping("/api/pharmacy/dispense/prescription/{prescriptionId}")
    List<PharmacyDispenseDto> getDispenseRecordsByPrescription(@PathVariable("prescriptionId") Long prescriptionId);
}
