package com.example.booking_orchestrator.controller;

import com.example.booking_orchestrator.dto.BookingRequest;
import com.example.booking_orchestrator.dto.BookingResponse;
import com.example.booking_orchestrator.dto.SagaTransactionResponse;
import com.example.booking_orchestrator.enums.SagaStatus;
import com.example.booking_orchestrator.service.BookingOrchestratorService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/booking")
public class BookingOrchestratorController {

    private final BookingOrchestratorService bookingOrchestratorService;

    public BookingOrchestratorController(BookingOrchestratorService bookingOrchestratorService) {
        this.bookingOrchestratorService = bookingOrchestratorService;
    }

    /**
     * API tiếp nhận yêu cầu đặt lịch khám và kích hoạt Saga Orchestration.
     * Hỗ trợ header tùy chọn Idempotency-Key để chống gửi trùng yêu cầu.
     */
    @PostMapping("/appointments")
    public ResponseEntity<BookingResponse> bookAppointment(
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody BookingRequest request) {
        BookingResponse response = bookingOrchestratorService.executeBookingSaga(request, idempotencyKey);
        HttpStatus status = response.isIdempotentReplay() ? HttpStatus.OK : HttpStatus.CREATED;
        return ResponseEntity.status(status).body(response);
    }

    /**
     * Tra cứu trạng thái Saga Transaction theo ID.
     */
    @GetMapping("/sagas/{sagaId}")
    public ResponseEntity<SagaTransactionResponse> getSagaById(@PathVariable Long sagaId) {
        return ResponseEntity.ok(bookingOrchestratorService.getSagaById(sagaId));
    }

    /**
     * Tra cứu trạng thái Saga Transaction theo mã Saga (sagaCode).
     */
    @GetMapping("/sagas/code/{sagaCode}")
    public ResponseEntity<SagaTransactionResponse> getSagaByCode(@PathVariable String sagaCode) {
        return ResponseEntity.ok(bookingOrchestratorService.getSagaByCode(sagaCode));
    }

    /**
     * Tra cứu danh sách Saga Transactions (hỗ trợ lọc theo patientId, status).
     */
    @GetMapping("/sagas")
    public ResponseEntity<List<SagaTransactionResponse>> getSagas(
            @RequestParam(required = false) Long patientId,
            @RequestParam(required = false) SagaStatus status) {
        return ResponseEntity.ok(bookingOrchestratorService.getSagas(patientId, status));
    }
}
