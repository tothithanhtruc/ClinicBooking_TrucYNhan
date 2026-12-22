package com.example.booking_orchestrator.enums;

public enum SagaStatus {
    STARTED,
    VALIDATING,
    CREATING_APPOINTMENT,
    CREATING_INVOICE,
    PROCESSING_PAYMENT,
    CONFIRMING_APPOINTMENT,
    COMPLETED,
    COMPENSATING,
    FAILED
}
