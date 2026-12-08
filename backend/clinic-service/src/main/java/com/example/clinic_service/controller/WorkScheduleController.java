package com.example.clinic_service.controller;

import com.example.clinic_service.dto.TimeSlotResponse;
import com.example.clinic_service.dto.WorkScheduleRequest;
import com.example.clinic_service.dto.WorkScheduleResponse;
import com.example.clinic_service.service.WorkScheduleService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/clinic/work-schedules")
public class WorkScheduleController {

    private final WorkScheduleService workScheduleService;

    public WorkScheduleController(WorkScheduleService workScheduleService) {
        this.workScheduleService = workScheduleService;
    }

    // Lấy danh sách lịch làm việc (hỗ trợ lọc theo doctorId, specialtyId, workDate, fromDate..toDate, status)
    @GetMapping
    public ResponseEntity<List<WorkScheduleResponse>> getWorkSchedules(
            @RequestParam(required = false) Long doctorId,
            @RequestParam(required = false) Long specialtyId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate workDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(
                workScheduleService.getWorkSchedules(doctorId, specialtyId, workDate, fromDate, toDate, status));
    }

    // Lấy chi tiết lịch làm việc theo ID
    @GetMapping("/{id}")
    public ResponseEntity<WorkScheduleResponse> getWorkScheduleById(
            @PathVariable Long id) {
        return ResponseEntity.ok(workScheduleService.getWorkScheduleById(id));
    }

    // Lấy lịch làm việc theo bác sĩ
    @GetMapping("/doctor/{doctorId}")
    public ResponseEntity<List<WorkScheduleResponse>> getWorkSchedulesByDoctor(
            @PathVariable Long doctorId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate workDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(
                workScheduleService.getWorkSchedulesByDoctor(doctorId, workDate, fromDate, toDate, status));
    }

    // Lấy lịch làm việc khả dụng (AVAILABLE) theo bác sĩ
    @GetMapping("/doctor/{doctorId}/available")
    public ResponseEntity<List<WorkScheduleResponse>> getAvailableSchedulesByDoctor(
            @PathVariable Long doctorId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate workDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate) {
        return ResponseEntity.ok(
                workScheduleService.getWorkSchedulesByDoctor(doctorId, workDate, fromDate, toDate, "AVAILABLE"));
    }

    // Chia khung giờ khám (slots) theo ID lịch làm việc
    @GetMapping("/{id}/slots")
    public ResponseEntity<List<TimeSlotResponse>> getScheduleSlots(
            @PathVariable Long id) {
        return ResponseEntity.ok(workScheduleService.getScheduleSlots(id));
    }

    // Lấy tất cả khung giờ khả dụng của bác sĩ trong ngày
    @GetMapping("/doctor/{doctorId}/slots")
    public ResponseEntity<List<TimeSlotResponse>> getDoctorAvailableSlots(
            @PathVariable Long doctorId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate workDate) {
        return ResponseEntity.ok(workScheduleService.getDoctorAvailableSlots(doctorId, workDate));
    }

    // Tạo mới lịch làm việc
    @PostMapping
    public ResponseEntity<WorkScheduleResponse> createWorkSchedule(
            @Valid @RequestBody WorkScheduleRequest request) {
        WorkScheduleResponse response = workScheduleService.createWorkSchedule(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Cập nhật lịch làm việc
    @PutMapping("/{id}")
    public ResponseEntity<WorkScheduleResponse> updateWorkSchedule(
            @PathVariable Long id,
            @Valid @RequestBody WorkScheduleRequest request) {
        return ResponseEntity.ok(workScheduleService.updateWorkSchedule(id, request));
    }

    // Cập nhật trạng thái lịch làm việc
    @PatchMapping("/{id}/status")
    public ResponseEntity<WorkScheduleResponse> updateWorkScheduleStatus(
            @PathVariable Long id,
            @RequestParam String status) {
        return ResponseEntity.ok(workScheduleService.updateWorkScheduleStatus(id, status));
    }

    // Xóa lịch làm việc
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteWorkSchedule(
            @PathVariable Long id) {
        workScheduleService.deleteWorkSchedule(id);
        return ResponseEntity.noContent().build();
    }
}
