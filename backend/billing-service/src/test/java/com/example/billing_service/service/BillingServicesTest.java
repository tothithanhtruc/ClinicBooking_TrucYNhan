package com.example.billing_service.service;

import com.example.billing_service.client.ClinicServiceClient;
import com.example.billing_service.client.PharmacyServiceClient;
import com.example.billing_service.dto.InvoiceDetailRequest;
import com.example.billing_service.dto.InvoiceRequest;
import com.example.billing_service.dto.InvoiceResponse;
import com.example.billing_service.dto.PaymentRequest;
import com.example.billing_service.dto.PaymentResponse;
import com.example.billing_service.entity.Invoice;
import com.example.billing_service.entity.InvoiceStatus;
import com.example.billing_service.entity.Payment;
import com.example.billing_service.entity.PaymentStatus;
import com.example.billing_service.exception.ConflictException;
import com.example.billing_service.repository.InvoiceDetailRepository;
import com.example.billing_service.repository.InvoiceRepository;
import com.example.billing_service.repository.PaymentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BillingServicesTest {

    @Mock
    private InvoiceRepository invoiceRepository;

    @Mock
    private InvoiceDetailRepository invoiceDetailRepository;

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private ClinicServiceClient clinicServiceClient;

    @Mock
    private PharmacyServiceClient pharmacyServiceClient;

    @InjectMocks
    private InvoiceService invoiceService;

    @InjectMocks
    private PaymentService paymentService;

    @Test
    void createInvoice_calculatesTotalsAndDiscountCorrectly() {
        InvoiceDetailRequest item = new InvoiceDetailRequest();
        item.setItemType("CONSULTATION");
        item.setDescription("Khám nội tổng quát");
        item.setQuantity(1);
        item.setUnitPrice(new BigDecimal("200000"));

        InvoiceRequest request = new InvoiceRequest();
        request.setPatientId(1L);
        request.setAppointmentId(10L);
        request.setDiscountAmount(new BigDecimal("20000"));
        request.setItems(List.of(item));

        when(invoiceRepository.save(any(Invoice.class))).thenAnswer(inv -> {
            Invoice i = inv.getArgument(0);
            i.setId(1L);
            return i;
        });

        InvoiceResponse response = invoiceService.createInvoice(request);

        assertEquals(new BigDecimal("200000"), response.getTotalAmount());
        assertEquals(new BigDecimal("20000"), response.getDiscountAmount());
        assertEquals(new BigDecimal("180000"), response.getFinalAmount());
        assertEquals(InvoiceStatus.UNPAID, response.getStatus());
    }

    @Test
    void processPayment_recordsFailedPaymentWithoutMarkingInvoicePaid() {
        Invoice invoice = new Invoice();
        invoice.setId(1L);
        invoice.setInvoiceCode("INV-20261215-TEST01");
        invoice.setFinalAmount(new BigDecimal("180000"));
        invoice.setStatus(InvoiceStatus.UNPAID);

        PaymentRequest request = new PaymentRequest();
        request.setInvoiceId(1L);
        request.setPaymentMethod("VNPAY");
        request.setAmount(new BigDecimal("180000"));
        request.setPaymentStatus(PaymentStatus.FAILED);
        request.setTransactionReference("TX-FAIL-001");

        when(invoiceRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(invoice));
        when(paymentRepository.existsByTransactionReferenceIgnoreCase("TX-FAIL-001")).thenReturn(false);
        when(paymentRepository.findByInvoiceIdOrderByCreatedAtDescIdDesc(1L)).thenReturn(List.of());
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(10L);
            return p;
        });

        PaymentResponse response = paymentService.processPayment(request);

        assertEquals(PaymentStatus.FAILED, response.getPaymentStatus());
        assertEquals(InvoiceStatus.UNPAID, invoice.getStatus());
        assertNull(response.getPaidAt());
        verify(paymentRepository).save(any(Payment.class));
    }

    @Test
    void processPayment_preventsDuplicatePaymentWhenAlreadyPaid() {
        Invoice invoice = new Invoice();
        invoice.setId(1L);
        invoice.setInvoiceCode("INV-20261215-TEST02");
        invoice.setFinalAmount(new BigDecimal("180000"));
        invoice.setStatus(InvoiceStatus.PAID);

        PaymentRequest request = new PaymentRequest();
        request.setInvoiceId(1L);
        request.setPaymentMethod("CASH");
        request.setAmount(new BigDecimal("180000"));

        when(invoiceRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(invoice));

        assertThrows(ConflictException.class, () -> paymentService.processPayment(request));
        verify(paymentRepository, never()).save(any());
    }
}
