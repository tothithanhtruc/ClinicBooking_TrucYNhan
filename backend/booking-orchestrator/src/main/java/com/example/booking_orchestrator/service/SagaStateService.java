package com.example.booking_orchestrator.service;

import com.example.booking_orchestrator.entity.SagaTransaction;
import com.example.booking_orchestrator.enums.SagaStatus;
import com.example.booking_orchestrator.repository.SagaTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

/**
 * Quản lý việc lưu trạng thái Saga Transaction trong các giao dịch cục bộ độc lập (REQUIRES_NEW).
 * Nhờ tách khỏi luồng gọi Feign, mọi chuyển trạng thái Saga đều được commit ngay vào booking_orchestrator_db
 * mà không giữ kết nối database xuyên suốt lời gọi mạng giữa các microservices.
 */
@Service
public class SagaStateService {

    private static final DateTimeFormatter CODE_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final SagaTransactionRepository sagaTransactionRepository;

    public SagaStateService(SagaTransactionRepository sagaTransactionRepository) {
        this.sagaTransactionRepository = sagaTransactionRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public SagaTransaction startSaga(Long patientId, Long doctorId, String idempotencyKey) {
        SagaTransaction saga = new SagaTransaction();
        saga.setSagaCode(generateSagaCode());
        saga.setIdempotencyKey(idempotencyKey);
        saga.setPatientId(patientId);
        saga.setDoctorId(doctorId);
        saga.setCurrentStatus(SagaStatus.STARTED);
        return sagaTransactionRepository.saveAndFlush(saga);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public SagaTransaction updateStatus(Long sagaId, SagaStatus newStatus) {
        SagaTransaction saga = findByIdOrThrow(sagaId);
        saga.setCurrentStatus(newStatus);
        return sagaTransactionRepository.saveAndFlush(saga);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public SagaTransaction recordAppointmentCreated(Long sagaId, Long appointmentId) {
        SagaTransaction saga = findByIdOrThrow(sagaId);
        saga.setAppointmentId(appointmentId);
        return sagaTransactionRepository.saveAndFlush(saga);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public SagaTransaction recordInvoiceCreated(Long sagaId, Long invoiceId) {
        SagaTransaction saga = findByIdOrThrow(sagaId);
        saga.setInvoiceId(invoiceId);
        return sagaTransactionRepository.saveAndFlush(saga);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public SagaTransaction recordPaymentProcessed(Long sagaId, Long paymentId) {
        SagaTransaction saga = findByIdOrThrow(sagaId);
        saga.setPaymentId(paymentId);
        return sagaTransactionRepository.saveAndFlush(saga);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public SagaTransaction markCompleted(Long sagaId) {
        SagaTransaction saga = findByIdOrThrow(sagaId);
        saga.setCurrentStatus(SagaStatus.COMPLETED);
        saga.setFailureReason(null);
        return sagaTransactionRepository.saveAndFlush(saga);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public SagaTransaction markCompensating(Long sagaId, String failureReason) {
        SagaTransaction saga = findByIdOrThrow(sagaId);
        saga.setCurrentStatus(SagaStatus.COMPENSATING);
        saga.setFailureReason(failureReason);
        return sagaTransactionRepository.saveAndFlush(saga);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public SagaTransaction markFailed(Long sagaId, String failureReason, String compensationDetails) {
        SagaTransaction saga = findByIdOrThrow(sagaId);
        saga.setCurrentStatus(SagaStatus.FAILED);
        saga.setFailureReason(failureReason);
        saga.setCompensationDetails(compensationDetails);
        return sagaTransactionRepository.saveAndFlush(saga);
    }

    private SagaTransaction findByIdOrThrow(Long sagaId) {
        return sagaTransactionRepository.findById(sagaId)
                .orElseThrow(() -> new IllegalStateException("Không tìm thấy SagaTransaction ID: " + sagaId));
    }

    private String generateSagaCode() {
        String datePart = LocalDateTime.now().format(CODE_DATE_FMT);
        String randomPart = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return "SAGA-" + datePart + "-" + randomPart;
    }
}
