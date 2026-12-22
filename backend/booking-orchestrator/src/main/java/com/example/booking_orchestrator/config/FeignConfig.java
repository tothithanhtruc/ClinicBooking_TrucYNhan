package com.example.booking_orchestrator.config;

import feign.Retryer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FeignConfig {

    /**
     * Tắt cơ chế auto-retry mặc định của Feign để tránh gọi trùng các request POST không idempotent
     * (như tạo lịch khám, tạo hóa đơn, thanh toán).
     * Cơ chế retry an toàn sẽ được kiểm soát chủ động qua SafeRetryExecutor chỉ cho các lời gọi đọc (GET)
     * và các bước compensation/idempotent.
     */
    @Bean
    public Retryer feignRetryer() {
        return Retryer.NEVER_RETRY;
    }
}
