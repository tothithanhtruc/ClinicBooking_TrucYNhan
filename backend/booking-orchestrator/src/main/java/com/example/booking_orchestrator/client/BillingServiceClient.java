package com.example.booking_orchestrator.client;

import com.example.booking_orchestrator.dto.BillingInvoiceRequest;
import com.example.booking_orchestrator.dto.BillingInvoiceResponse;
import com.example.booking_orchestrator.dto.BillingPaymentRequest;
import com.example.booking_orchestrator.dto.BillingPaymentResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "billing-service")
public interface BillingServiceClient {

    @GetMapping("/api/billing/invoices/{id}")
    BillingInvoiceResponse getInvoiceById(@PathVariable("id") Long id);

    @PostMapping("/api/billing/invoices")
    BillingInvoiceResponse createInvoice(@RequestBody BillingInvoiceRequest request);

    @PutMapping("/api/billing/invoices/{id}/cancel")
    BillingInvoiceResponse cancelInvoice(@PathVariable("id") Long id);

    @PostMapping("/api/billing/payments")
    BillingPaymentResponse processPayment(@RequestBody BillingPaymentRequest request);
}
