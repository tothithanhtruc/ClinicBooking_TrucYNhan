package com.example.billing_service.controller;

import com.example.billing_service.dto.InvoiceDetailRequest;
import com.example.billing_service.dto.InvoiceRequest;
import com.example.billing_service.dto.InvoiceResponse;
import com.example.billing_service.entity.InvoiceStatus;
import com.example.billing_service.service.InvoiceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/billing/invoices")
public class InvoiceController {

    private final InvoiceService invoiceService;

    public InvoiceController(InvoiceService invoiceService) {
        this.invoiceService = invoiceService;
    }

    // Lấy danh sách hóa đơn (có lọc tùy chọn)
    @GetMapping
    public ResponseEntity<List<InvoiceResponse>> getInvoices(
            @RequestParam(required = false) Long patientId,
            @RequestParam(required = false) Long appointmentId,
            @RequestParam(required = false) InvoiceStatus status) {
        return ResponseEntity.ok(invoiceService.getInvoices(patientId, appointmentId, status));
    }

    // Xem chi tiết hóa đơn theo ID
    @GetMapping("/{id}")
    public ResponseEntity<InvoiceResponse> getInvoiceById(@PathVariable Long id) {
        return ResponseEntity.ok(invoiceService.getInvoiceById(id));
    }

    // Tìm danh sách hóa đơn theo bệnh nhân
    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<InvoiceResponse>> getInvoicesByPatient(@PathVariable Long patientId) {
        return ResponseEntity.ok(invoiceService.getInvoicesByPatient(patientId));
    }

    // Tạo hóa đơn mới
    @PostMapping
    public ResponseEntity<InvoiceResponse> createInvoice(@Valid @RequestBody InvoiceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(invoiceService.createInvoice(request));
    }

    // Thêm chi tiết vào hóa đơn và tính lại tổng tiền
    @PostMapping("/{id}/details")
    public ResponseEntity<InvoiceResponse> addInvoiceDetail(
            @PathVariable Long id,
            @Valid @RequestBody InvoiceDetailRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(invoiceService.addInvoiceDetail(id, request));
    }

    // Hủy hóa đơn
    @PutMapping("/{id}/cancel")
    public ResponseEntity<InvoiceResponse> cancelInvoice(@PathVariable Long id) {
        return ResponseEntity.ok(invoiceService.cancelInvoice(id));
    }
}
