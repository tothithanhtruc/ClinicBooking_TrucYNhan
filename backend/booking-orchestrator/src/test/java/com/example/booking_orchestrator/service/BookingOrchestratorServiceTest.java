package com.example.booking_orchestrator.service;

import com.example.booking_orchestrator.client.BillingServiceClient;
import com.example.booking_orchestrator.client.ClinicServiceClient;
import com.example.booking_orchestrator.dto.*;
import com.example.booking_orchestrator.entity.SagaTransaction;
import com.example.booking_orchestrator.enums.SagaStatus;
import com.example.booking_orchestrator.exception.SagaExecutionException;
import com.example.booking_orchestrator.repository.SagaTransactionRepository;
import feign.FeignException;
import feign.Request;
import feign.RetryableException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingOrchestratorServiceTest {

    @Mock
    private SagaTransactionRepository sagaTransactionRepository;

    @Mock
    private SagaStateService sagaStateService;

    @Mock
    private ClinicServiceClient clinicServiceClient;

    @Mock
    private BillingServiceClient billingServiceClient;

    private BookingOrchestratorService orchestratorService;

    private SagaTransaction activeSaga;

    @BeforeEach
    void setUp() {
        SafeRetryExecutor retryExecutor = new SafeRetryExecutor(2, 0);
        orchestratorService = new BookingOrchestratorService(
                sagaTransactionRepository,
                sagaStateService,
                clinicServiceClient,
                billingServiceClient,
                retryExecutor
        );

        activeSaga = new SagaTransaction();
        activeSaga.setId(1L);
        activeSaga.setSagaCode("SAGA-20261223-TEST01");
        activeSaga.setPatientId(1L);
        activeSaga.setDoctorId(2L);
        activeSaga.setCurrentStatus(SagaStatus.STARTED);

        lenient().when(sagaStateService.startSaga(any(), any(), any())).thenReturn(activeSaga);
        lenient().when(sagaStateService.updateStatus(eq(1L), any())).thenAnswer(inv -> {
            activeSaga.setCurrentStatus(inv.getArgument(1));
            return activeSaga;
        });
        lenient().when(sagaStateService.recordAppointmentCreated(eq(1L), anyLong())).thenAnswer(inv -> {
            activeSaga.setAppointmentId(inv.getArgument(1));
            return activeSaga;
        });
        lenient().when(sagaStateService.recordInvoiceCreated(eq(1L), anyLong())).thenAnswer(inv -> {
            activeSaga.setInvoiceId(inv.getArgument(1));
            return activeSaga;
        });
        lenient().when(sagaStateService.recordPaymentProcessed(eq(1L), anyLong())).thenAnswer(inv -> {
            activeSaga.setPaymentId(inv.getArgument(1));
            return activeSaga;
        });
        lenient().when(sagaStateService.markCompleted(eq(1L))).thenAnswer(inv -> {
            activeSaga.setCurrentStatus(SagaStatus.COMPLETED);
            return activeSaga;
        });
        lenient().when(sagaStateService.markCompensating(eq(1L), any())).thenAnswer(inv -> {
            activeSaga.setCurrentStatus(SagaStatus.COMPENSATING);
            activeSaga.setFailureReason(inv.getArgument(1));
            return activeSaga;
        });
        lenient().when(sagaStateService.markFailed(eq(1L), any(), any())).thenAnswer(inv -> {
            activeSaga.setCurrentStatus(SagaStatus.FAILED);
            activeSaga.setFailureReason(inv.getArgument(1));
            activeSaga.setCompensationDetails(inv.getArgument(2));
            return activeSaga;
        });
    }

    @Test
    void executeBookingSaga_successFlow_completesAllSteps() {
        BookingRequest req = buildValidRequest("SUCCESS");
        mockValidClinicPreconditions(req);

        ClinicAppointmentResponse pendingAppt = buildAppointment(10L, "PENDING");
        ClinicAppointmentResponse confirmedAppt = buildAppointment(10L, "CONFIRMED");
        when(clinicServiceClient.createAppointment(any())).thenReturn(pendingAppt);
        when(clinicServiceClient.confirmAppointment(10L)).thenReturn(confirmedAppt);

        BillingInvoiceResponse unpaidInv = buildInvoice(20L, "UNPAID", new BigDecimal("300000"));
        BillingInvoiceResponse paidInv = buildInvoice(20L, "PAID", new BigDecimal("300000"));
        when(billingServiceClient.createInvoice(any())).thenReturn(unpaidInv);
        when(billingServiceClient.getInvoiceById(20L)).thenReturn(paidInv);

        BillingPaymentResponse successPay = buildPayment(30L, 20L, "SUCCESS", "PAID");
        when(billingServiceClient.processPayment(any())).thenReturn(successPay);

        BookingResponse response = orchestratorService.executeBookingSaga(req, "IDEM-001");

        assertEquals(SagaStatus.COMPLETED, response.getSagaStatus());
        assertEquals(10L, response.getAppointmentId());
        assertEquals(20L, response.getInvoiceId());
        assertEquals(30L, response.getPaymentId());
        assertEquals("CONFIRMED", response.getAppointment().getStatus());
        assertFalse(response.isIdempotentReplay());

        verify(clinicServiceClient, never()).cancelAppointment(anyLong());
        verify(billingServiceClient, never()).cancelInvoice(anyLong());
    }

    @Test
    void executeBookingSaga_paymentFailed_compensatesInvoiceAndAppointment() {
        BookingRequest req = buildValidRequest("FAILED");
        mockValidClinicPreconditions(req);

        when(clinicServiceClient.createAppointment(any())).thenReturn(buildAppointment(11L, "PENDING"));
        when(billingServiceClient.createInvoice(any())).thenReturn(buildInvoice(21L, "UNPAID", new BigDecimal("300000")));
        when(billingServiceClient.processPayment(any())).thenReturn(buildPayment(31L, 21L, "FAILED", "UNPAID"));

        SagaExecutionException ex = assertThrows(
                SagaExecutionException.class,
                () -> orchestratorService.executeBookingSaga(req, null)
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getHttpStatus());
        assertEquals(SagaStatus.FAILED, ex.getSagaTransaction().getCurrentStatus());
        assertEquals(11L, ex.getSagaTransaction().getAppointmentId());
        assertEquals(21L, ex.getSagaTransaction().getInvoiceId());
        assertEquals(31L, ex.getSagaTransaction().getPaymentId());

        verify(billingServiceClient).cancelInvoice(21L);
        verify(clinicServiceClient).cancelAppointment(11L);
        verify(clinicServiceClient, never()).confirmAppointment(anyLong());
    }

    @Test
    void executeBookingSaga_invoiceCreationFailed_compensatesAppointmentOnly() {
        BookingRequest req = buildValidRequest("SUCCESS");
        mockValidClinicPreconditions(req);

        when(clinicServiceClient.createAppointment(any())).thenReturn(buildAppointment(12L, "PENDING"));
        Request dummyReq = Request.create(Request.HttpMethod.POST, "/api/billing/invoices",
                Collections.emptyMap(), null, StandardCharsets.UTF_8, null);
        when(billingServiceClient.createInvoice(any())).thenThrow(
                new FeignException.BadRequest("Bad Request", dummyReq,
                        "{\"message\":\"Số tiền giảm giá không được vượt quá tổng tiền\"}".getBytes(StandardCharsets.UTF_8),
                        Collections.emptyMap())
        );

        SagaExecutionException ex = assertThrows(
                SagaExecutionException.class,
                () -> orchestratorService.executeBookingSaga(req, null)
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getHttpStatus());
        assertTrue(ex.getMessage().contains("Số tiền giảm giá"));
        assertEquals(SagaStatus.FAILED, ex.getSagaTransaction().getCurrentStatus());

        verify(clinicServiceClient).cancelAppointment(12L);
        verify(billingServiceClient, never()).cancelInvoice(anyLong());
    }

    @Test
    void executeBookingSaga_billingUnavailable_returns503AndCancelsAppointment() {
        BookingRequest req = buildValidRequest("SUCCESS");
        mockValidClinicPreconditions(req);

        when(clinicServiceClient.createAppointment(any())).thenReturn(buildAppointment(13L, "PENDING"));
        Request dummyReq = Request.create(Request.HttpMethod.POST, "/api/billing/invoices",
                Collections.emptyMap(), null, StandardCharsets.UTF_8, null);
        when(billingServiceClient.createInvoice(any())).thenThrow(
                new RetryableException(503, "Connection refused", Request.HttpMethod.POST, (Long) null, dummyReq)
        );

        SagaExecutionException ex = assertThrows(
                SagaExecutionException.class,
                () -> orchestratorService.executeBookingSaga(req, null)
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getHttpStatus());
        assertEquals(SagaStatus.FAILED, ex.getSagaTransaction().getCurrentStatus());
        verify(clinicServiceClient).cancelAppointment(13L);
    }

    @Test
    void executeBookingSaga_idempotentReplay_returnsExistingCompletedSaga() {
        SagaTransaction completed = new SagaTransaction();
        completed.setId(99L);
        completed.setSagaCode("SAGA-20261223-DONE99");
        completed.setIdempotencyKey("IDEM-REPLAY");
        completed.setAppointmentId(50L);
        completed.setInvoiceId(60L);
        completed.setPaymentId(70L);
        completed.setCurrentStatus(SagaStatus.COMPLETED);

        when(sagaTransactionRepository.findByIdempotencyKey("IDEM-REPLAY")).thenReturn(Optional.of(completed));
        when(clinicServiceClient.getAppointmentById(50L)).thenReturn(buildAppointment(50L, "CONFIRMED"));
        when(billingServiceClient.getInvoiceById(60L)).thenReturn(buildInvoice(60L, "PAID", new BigDecimal("300000")));

        BookingResponse resp = orchestratorService.executeBookingSaga(buildValidRequest("SUCCESS"), "IDEM-REPLAY");

        assertTrue(resp.isIdempotentReplay());
        assertEquals(99L, resp.getSagaId());
        assertEquals(SagaStatus.COMPLETED, resp.getSagaStatus());
        verify(clinicServiceClient, never()).createAppointment(any());
        verify(billingServiceClient, never()).createInvoice(any());
    }

    private BookingRequest buildValidRequest(String paymentStatus) {
        BookingRequest req = new BookingRequest();
        req.setPatientId(1L);
        req.setDoctorId(2L);
        req.setAppointmentDate(LocalDate.now().plusDays(2));
        req.setStartTime(LocalTime.of(9, 0));
        req.setEndTime(LocalTime.of(9, 30));
        req.setReason("Khám tổng quát");
        req.setPaymentMethod("CASH");
        req.setPaymentStatus(paymentStatus);
        return req;
    }

    private void mockValidClinicPreconditions(BookingRequest req) {
        ClinicPatientDto patient = new ClinicPatientDto();
        patient.setId(req.getPatientId());
        patient.setFullName("Nguyễn Minh Khang");
        patient.setStatus("ACTIVE");

        ClinicDoctorDto doctor = new ClinicDoctorDto();
        doctor.setId(req.getDoctorId());
        doctor.setFullName("BS. Lê Thị Thu");
        doctor.setConsultationFee(new BigDecimal("300000"));
        doctor.setStatus("ACTIVE");

        ClinicWorkScheduleDto schedule = new ClinicWorkScheduleDto();
        schedule.setId(1L);
        schedule.setDoctorId(req.getDoctorId());
        schedule.setWorkDate(req.getAppointmentDate());
        schedule.setStartTime(LocalTime.of(8, 0));
        schedule.setEndTime(LocalTime.of(12, 0));
        schedule.setMaxBookings(1);
        schedule.setStatus("AVAILABLE");

        when(clinicServiceClient.getPatientById(req.getPatientId())).thenReturn(patient);
        when(clinicServiceClient.getDoctorById(req.getDoctorId())).thenReturn(doctor);
        when(clinicServiceClient.getAvailableSchedulesByDoctor(req.getDoctorId(), req.getAppointmentDate()))
                .thenReturn(List.of(schedule));
        when(clinicServiceClient.getAppointments(null, req.getDoctorId(), req.getAppointmentDate()))
                .thenReturn(List.of());
        when(clinicServiceClient.getAppointments(req.getPatientId(), null, req.getAppointmentDate()))
                .thenReturn(List.of());
    }

    private ClinicAppointmentResponse buildAppointment(Long id, String status) {
        ClinicAppointmentResponse resp = new ClinicAppointmentResponse();
        resp.setId(id);
        resp.setPatientId(1L);
        resp.setDoctorId(2L);
        resp.setConsultationFee(new BigDecimal("300000"));
        resp.setStatus(status);
        return resp;
    }

    private BillingInvoiceResponse buildInvoice(Long id, String status, BigDecimal finalAmount) {
        BillingInvoiceResponse resp = new BillingInvoiceResponse();
        resp.setId(id);
        resp.setInvoiceCode("INV-TEST-" + id);
        resp.setPatientId(1L);
        resp.setFinalAmount(finalAmount);
        resp.setStatus(status);
        return resp;
    }

    private BillingPaymentResponse buildPayment(Long id, Long invoiceId, String paymentStatus, String invoiceStatus) {
        BillingPaymentResponse resp = new BillingPaymentResponse();
        resp.setId(id);
        resp.setInvoiceId(invoiceId);
        resp.setPaymentCode("PAY-TEST-" + id);
        resp.setPaymentStatus(paymentStatus);
        resp.setInvoiceStatus(invoiceStatus);
        resp.setAmount(new BigDecimal("300000"));
        return resp;
    }
}
