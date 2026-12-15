package com.example.pharmacy_service.client;

import com.example.pharmacy_service.dto.MedicalPrescriptionResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.Map;

@FeignClient(name = "medical-service")
public interface MedicalServiceClient {

    @GetMapping("/api/medical/prescriptions/{id}")
    MedicalPrescriptionResponse getPrescriptionById(@PathVariable("id") Long id);

    @PutMapping("/api/medical/prescriptions/{id}/status")
    MedicalPrescriptionResponse updatePrescriptionStatus(
            @PathVariable("id") Long id,
            @RequestBody Map<String, String> body
    );
}
