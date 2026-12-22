package com.example.booking_orchestrator.exception;

import com.example.booking_orchestrator.entity.SagaTransaction;
import org.springframework.http.HttpStatus;

public class SagaExecutionException extends RuntimeException {

    private final HttpStatus httpStatus;
    private final SagaTransaction sagaTransaction;

    public SagaExecutionException(HttpStatus httpStatus, String message, SagaTransaction sagaTransaction) {
        super(message);
        this.httpStatus = httpStatus;
        this.sagaTransaction = sagaTransaction;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }

    public SagaTransaction getSagaTransaction() {
        return sagaTransaction;
    }
}
