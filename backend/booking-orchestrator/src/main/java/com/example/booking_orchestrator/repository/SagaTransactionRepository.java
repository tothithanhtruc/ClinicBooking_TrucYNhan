package com.example.booking_orchestrator.repository;

import com.example.booking_orchestrator.entity.SagaTransaction;
import com.example.booking_orchestrator.enums.SagaStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SagaTransactionRepository extends JpaRepository<SagaTransaction, Long> {

    Optional<SagaTransaction> findBySagaCodeIgnoreCase(String sagaCode);

    Optional<SagaTransaction> findByIdempotencyKey(String idempotencyKey);

    List<SagaTransaction> findAllByOrderByCreatedAtDescIdDesc();

    List<SagaTransaction> findByPatientIdOrderByCreatedAtDescIdDesc(Long patientId);

    List<SagaTransaction> findByCurrentStatusOrderByCreatedAtDescIdDesc(SagaStatus currentStatus);

    List<SagaTransaction> findByPatientIdAndCurrentStatusOrderByCreatedAtDescIdDesc(Long patientId, SagaStatus currentStatus);
}
