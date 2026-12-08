
package com.example.medical_record_service.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/medical")
public class MedicalTestController {

    @GetMapping("/test")
    public Map<String, String> test() {
        return Map.of(
            "service", "Medical Service",
            "status", "running",
            "message", "Medical Service hoat dong thanh cong!"
        );
    }
}
