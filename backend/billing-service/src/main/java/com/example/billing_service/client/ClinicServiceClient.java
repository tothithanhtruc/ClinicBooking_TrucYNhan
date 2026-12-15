package com.example.billing_service.client;

import com.example.billing_service.dto.ClinicAppointmentDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.Map;

@FeignClient(name = "clinic-service")
public interface ClinicServiceClient {

    @GetMapping("/api/clinic/patients/{id}")
    Map<String, Object> getPatientById(@PathVariable("id") Long id);

    @GetMapping("/api/clinic/appointments/{id}")
    ClinicAppointmentDto getAppointmentById(@PathVariable("id") Long id);
}
