package com.example.booking_orchestrator.service;

import feign.FeignException;
import feign.RetryableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.function.Supplier;

/**
 * Thực thi cơ chế retry an toàn có giới hạn số lần và thời gian chờ (backoff).
 * CHỈ sử dụng cho các lời gọi chỉ đọc (GET) hoặc các thao tác idempotent/compensation
 * để tránh phát sinh dữ liệu trùng lặp ở các request POST tạo mới.
 */
@Component
public class SafeRetryExecutor {

    private static final Logger log = LoggerFactory.getLogger(SafeRetryExecutor.class);

    private final int maxAttempts;
    private final long backoffMillis;

    public SafeRetryExecutor(
            @Value("${saga.retry.max-attempts:3}") int maxAttempts,
            @Value("${saga.retry.backoff-millis:300}") long backoffMillis) {
        this.maxAttempts = Math.max(1, maxAttempts);
        this.backoffMillis = Math.max(0, backoffMillis);
    }

    public <T> T execute(String operationName, Supplier<T> action) {
        int attempt = 0;
        while (true) {
            attempt++;
            try {
                return action.get();
            } catch (RuntimeException ex) {
                if (!isTransientFailure(ex) || attempt >= maxAttempts) {
                    throw ex;
                }
                long delay = backoffMillis * attempt;
                log.warn("[SafeRetry] Thao tác '{}' thất bại tạm thời (lần {}/{}): {}. Thử lại sau {}ms...",
                        operationName, attempt, maxAttempts, ex.getMessage(), delay);
                sleepQuietly(delay);
            }
        }
    }

    private boolean isTransientFailure(RuntimeException ex) {
        if (ex instanceof RetryableException) {
            return true;
        }
        if (ex instanceof FeignException feignEx) {
            int status = feignEx.status();
            // Lỗi kết nối (status <= 0) hoặc lỗi máy chủ/service unavailable (5xx)
            return status <= 0 || status >= 500;
        }
        return false;
    }

    private void sleepQuietly(long millis) {
        if (millis <= 0) {
            return;
        }
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }
}
