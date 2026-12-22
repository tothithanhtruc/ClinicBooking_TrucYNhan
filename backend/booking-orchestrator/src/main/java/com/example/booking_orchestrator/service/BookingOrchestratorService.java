package com.example.booking_orchestrator.service;

import com.example.booking_orchestrator.client.BillingServiceClient;
import com.example.booking_orchestrator.client.ClinicServiceClient;
import com.example.booking_orchestrator.dto.BillingInvoiceRequest;
import com.example.booking_orchestrator.dto.BillingInvoiceResponse;
import com.example.booking_orchestrator.dto.BillingPaymentRequest;
import com.example.booking_orchestrator.dto.BillingPaymentResponse;
import com.example.booking_orchestrator.dto.BookingRequest;
import com.example.booking_orchestrator.dto.BookingResponse;
import com.example.booking_orchestrator.dto.ClinicAppointmentRequest;
import com.example.booking_orchestrator.dto.ClinicAppointmentResponse;
import com.example.booking_orchestrator.dto.ClinicDoctorDto;
import com.example.booking_orchestrator.dto.ClinicPatientDto;
import com.example.booking_orchestrator.dto.ClinicWorkScheduleDto;
import com.example.booking_orchestrator.dto.SagaTransactionResponse;
import com.example.booking_orchestrator.entity.SagaTransaction;
import com.example.booking_orchestrator.enums.SagaStatus;
import com.example.booking_orchestrator.exception.BadRequestException;
import com.example.booking_orchestrator.exception.ConflictException;
import com.example.booking_orchestrator.exception.ResourceNotFoundException;
import com.example.booking_orchestrator.exception.SagaExecutionException;
import com.example.booking_orchestrator.repository.SagaTransactionRepository;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Service điều phối quy trình đặt lịch khám theo mô hình Saga Orchestration.
 * Lưu ý: KHÔNG gắn @Transactional ở cấp độ toàn bộ quy trình điều phối,
 * để tránh giữ database transaction xuyên qua các lời gọi HTTP/Feign giữa các microservices.
 */
@Service
public class BookingOrchestratorService {

    private static final Logger log = LoggerFactory.getLogger(BookingOrchestratorService.class);

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String SCHEDULE_AVAILABLE = "AVAILABLE";
    private static final String APPOINTMENT_CANCELLED = "CANCELLED";
    private static final Set<String> ALLOWED_PAYMENT_STATUSES = Set.of("SUCCESS", "FAILED", "PENDING");
    private static final Pattern JSON_MESSAGE_PATTERN = Pattern.compile("\"message\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");

    private final SagaTransactionRepository sagaTransactionRepository;
    private final SagaStateService sagaStateService;
    private final ClinicServiceClient clinicServiceClient;
    private final BillingServiceClient billingServiceClient;
    private final SafeRetryExecutor safeRetryExecutor;

    public BookingOrchestratorService(
            SagaTransactionRepository sagaTransactionRepository,
            SagaStateService sagaStateService,
            ClinicServiceClient clinicServiceClient,
            BillingServiceClient billingServiceClient,
            SafeRetryExecutor safeRetryExecutor) {
        this.sagaTransactionRepository = sagaTransactionRepository;
        this.sagaStateService = sagaStateService;
        this.clinicServiceClient = clinicServiceClient;
        this.billingServiceClient = billingServiceClient;
        this.safeRetryExecutor = safeRetryExecutor;
    }

    /**
     * Điều phối toàn bộ quy trình đặt lịch khám bệnh (6 bước Saga + Compensation).
     */
    public BookingResponse executeBookingSaga(BookingRequest request, String headerIdempotencyKey) {
        String normalizedPaymentStatus = validatePaymentStatusInput(request.getPaymentStatus());
        String idempotencyKey = resolveIdempotencyKey(headerIdempotencyKey, request.getIdempotencyKey());

        // Chống gửi yêu cầu trùng bằng Idempotency-Key
        if (idempotencyKey != null) {
            Optional<SagaTransaction> existingOpt = sagaTransactionRepository.findByIdempotencyKey(idempotencyKey);
            if (existingOpt.isPresent()) {
                return handleDuplicateRequest(existingOpt.get());
            }
        }

        // BƯỚC 1: Tạo Saga Transaction với trạng thái STARTED
        SagaTransaction saga;
        try {
            saga = sagaStateService.startSaga(request.getPatientId(), request.getDoctorId(), idempotencyKey);
        } catch (DataIntegrityViolationException ex) {
            if (idempotencyKey != null) {
                Optional<SagaTransaction> raced = sagaTransactionRepository.findByIdempotencyKey(idempotencyKey);
                if (raced.isPresent()) {
                    return handleDuplicateRequest(raced.get());
                }
            }
            throw new ConflictException("Yêu cầu đặt lịch bị trùng lặp khóa chống gửi lại (idempotencyKey)");
        }

        Long sagaId = saga.getId();
        log.info("[Saga {}] Bắt đầu quy trình đặt lịch cho patientId={}, doctorId={}",
                saga.getSagaCode(), request.getPatientId(), request.getDoctorId());

        ClinicAppointmentResponse appointment = null;
        BillingInvoiceResponse invoice = null;
        BillingPaymentResponse payment = null;
        boolean paymentSucceededInBilling = false;
        boolean appointmentConfirmed = false;

        try {
            // BƯỚC 2A: Kiểm tra bệnh nhân, bác sĩ, lịch làm việc và khung giờ còn trống
            saga = sagaStateService.updateStatus(sagaId, SagaStatus.VALIDATING);
            validateBookingPreconditions(request);

            // BƯỚC 2B: Gọi Clinic Service tạo Appointment ở trạng thái PENDING
            saga = sagaStateService.updateStatus(sagaId, SagaStatus.CREATING_APPOINTMENT);
            appointment = createPendingAppointment(request);
            saga = sagaStateService.recordAppointmentCreated(sagaId, appointment.getId());
            log.info("[Saga {}] Đã tạo Appointment ID={} (status={})",
                    saga.getSagaCode(), appointment.getId(), appointment.getStatus());

            // BƯỚC 3: Gọi Billing Service tạo hóa đơn theo thông tin lịch khám
            saga = sagaStateService.updateStatus(sagaId, SagaStatus.CREATING_INVOICE);
            invoice = createInvoiceForAppointment(request, appointment.getId());
            saga = sagaStateService.recordInvoiceCreated(sagaId, invoice.getId());
            log.info("[Saga {}] Đã tạo Invoice ID={} (code={}, finalAmount={})",
                    saga.getSagaCode(), invoice.getId(), invoice.getInvoiceCode(), invoice.getFinalAmount());

            // BƯỚC 4: Gọi API thanh toán hiện có của Billing Service và ghi nhận kết quả
            saga = sagaStateService.updateStatus(sagaId, SagaStatus.PROCESSING_PAYMENT);
            BigDecimal finalAmount = invoice.getFinalAmount() != null ? invoice.getFinalAmount() : BigDecimal.ZERO;

            if (finalAmount.compareTo(BigDecimal.ZERO) > 0 || request.getPaymentAmount() != null) {
                payment = processInvoicePayment(request, invoice, normalizedPaymentStatus);
                saga = sagaStateService.recordPaymentProcessed(sagaId, payment.getId());
                paymentSucceededInBilling = "SUCCESS".equalsIgnoreCase(payment.getPaymentStatus());
                log.info("[Saga {}] Kết quả thanh toán Payment ID={} (paymentStatus={}, invoiceStatus={})",
                        saga.getSagaCode(), payment.getId(), payment.getPaymentStatus(), payment.getInvoiceStatus());

                // Không tự xem là thành công nếu Billing Service chưa ghi nhận thanh toán SUCCESS & hóa đơn PAID
                if (!paymentSucceededInBilling) {
                    throw new StepFailure(
                            HttpStatus.BAD_REQUEST,
                            "Thanh toán không thành công (trạng thái ghi nhận từ Billing Service: "
                                    + payment.getPaymentStatus() + ", mã giao dịch: " + payment.getPaymentCode() + ")"
                    );
                }
                if (!"PAID".equalsIgnoreCase(payment.getInvoiceStatus())) {
                    throw new StepFailure(
                            HttpStatus.BAD_REQUEST,
                            "Hóa đơn " + invoice.getInvoiceCode() + " chưa được thanh toán đủ (trạng thái: "
                                    + payment.getInvoiceStatus() + "), không thể xác nhận lịch khám"
                    );
                }
            } else {
                // Trường hợp hóa đơn có finalAmount = 0 (miễn phí hoặc giảm giá 100%)
                if (!"SUCCESS".equalsIgnoreCase(normalizedPaymentStatus)) {
                    throw new StepFailure(
                            HttpStatus.BAD_REQUEST,
                            "Yêu cầu thanh toán có trạng thái " + normalizedPaymentStatus + ", không thể xác nhận lịch khám"
                    );
                }
            }

            // BƯỚC 5: Xác nhận lịch khám tại Clinic Service (PENDING -> CONFIRMED)
            saga = sagaStateService.updateStatus(sagaId, SagaStatus.CONFIRMING_APPOINTMENT);
            appointment = confirmAppointmentWithRetry(appointment.getId());
            appointmentConfirmed = true;

            // Làm mới thông tin hóa đơn để trả về trạng thái PAID mới nhất cho người dùng
            invoice = fetchLatestInvoiceQuietly(invoice);

            saga = sagaStateService.markCompleted(sagaId);
            log.info("[Saga {}] Hoàn tất đặt lịch thành công! appointmentId={}, invoiceId={}, paymentId={}",
                    saga.getSagaCode(), saga.getAppointmentId(), saga.getInvoiceId(), saga.getPaymentId());

            return buildSuccessResponse(saga, appointment, invoice, payment, false);

        } catch (StepFailure failure) {
            SagaTransaction failedSaga = compensateAndFail(
                    sagaId,
                    saga.getSagaCode(),
                    appointment != null ? appointment.getId() : saga.getAppointmentId(),
                    invoice != null ? invoice.getId() : saga.getInvoiceId(),
                    payment != null ? payment.getId() : saga.getPaymentId(),
                    paymentSucceededInBilling,
                    appointmentConfirmed,
                    failure.reason
            );
            throw new SagaExecutionException(failure.httpStatus, failure.reason, failedSaga);
        } catch (RuntimeException ex) {
            String reason = "Lỗi không mong đợi trong quy trình Saga: " + ex.getMessage();
            log.error("[Saga {}] {}", saga.getSagaCode(), reason, ex);
            SagaTransaction failedSaga = compensateAndFail(
                    sagaId,
                    saga.getSagaCode(),
                    appointment != null ? appointment.getId() : saga.getAppointmentId(),
                    invoice != null ? invoice.getId() : saga.getInvoiceId(),
                    payment != null ? payment.getId() : saga.getPaymentId(),
                    paymentSucceededInBilling,
                    appointmentConfirmed,
                    reason
            );
            throw new SagaExecutionException(HttpStatus.INTERNAL_SERVER_ERROR, reason, failedSaga);
        }
    }

    /** Tra cứu chi tiết Saga theo ID. */
    public SagaTransactionResponse getSagaById(Long sagaId) {
        SagaTransaction saga = sagaTransactionRepository.findById(sagaId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy giao dịch Saga ID: " + sagaId));
        return convertToSagaResponse(saga);
    }

    /** Tra cứu chi tiết Saga theo mã Saga (sagaCode). */
    public SagaTransactionResponse getSagaByCode(String sagaCode) {
        SagaTransaction saga = sagaTransactionRepository.findBySagaCodeIgnoreCase(sagaCode.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy giao dịch Saga mã: " + sagaCode));
        return convertToSagaResponse(saga);
    }

    /** Tra cứu danh sách Saga (có lọc tùy chọn theo patientId hoặc status). */
    public List<SagaTransactionResponse> getSagas(Long patientId, SagaStatus status) {
        List<SagaTransaction> list;
        if (patientId != null && status != null) {
            list = sagaTransactionRepository.findByPatientIdAndCurrentStatusOrderByCreatedAtDescIdDesc(patientId, status);
        } else if (patientId != null) {
            list = sagaTransactionRepository.findByPatientIdOrderByCreatedAtDescIdDesc(patientId);
        } else if (status != null) {
            list = sagaTransactionRepository.findByCurrentStatusOrderByCreatedAtDescIdDesc(status);
        } else {
            list = sagaTransactionRepository.findAllByOrderByCreatedAtDescIdDesc();
        }
        return list.stream().map(this::convertToSagaResponse).toList();
    }

    // ==================== BƯỚC 2A: VALIDATION ====================

    private void validateBookingPreconditions(BookingRequest request) {
        // 1. Kiểm tra logic ngày giờ
        if (!request.getEndTime().isAfter(request.getStartTime())) {
            throw new StepFailure(HttpStatus.BAD_REQUEST, "Giờ kết thúc phải sau giờ bắt đầu");
        }
        LocalDate today = LocalDate.now();
        if (request.getAppointmentDate().isBefore(today)) {
            throw new StepFailure(HttpStatus.BAD_REQUEST, "Không thể đặt lịch khám trong quá khứ");
        }
        if (request.getAppointmentDate().equals(today) && !request.getStartTime().isAfter(LocalTime.now())) {
            throw new StepFailure(HttpStatus.BAD_REQUEST, "Không thể đặt lịch khám với giờ bắt đầu đã qua");
        }

        // 2. Kiểm tra bệnh nhân qua Clinic Service
        ClinicPatientDto patient = callClinicRead(
                "getPatientById",
                "Không tìm thấy bệnh nhân ID: " + request.getPatientId(),
                () -> clinicServiceClient.getPatientById(request.getPatientId())
        );
        if (patient == null || !STATUS_ACTIVE.equalsIgnoreCase(patient.getStatus())) {
            throw new StepFailure(HttpStatus.BAD_REQUEST, "Bệnh nhân đang ngừng hoạt động, không thể đặt lịch");
        }

        // 3. Kiểm tra bác sĩ qua Clinic Service
        ClinicDoctorDto doctor = callClinicRead(
                "getDoctorById",
                "Không tìm thấy bác sĩ ID: " + request.getDoctorId(),
                () -> clinicServiceClient.getDoctorById(request.getDoctorId())
        );
        if (doctor == null || !STATUS_ACTIVE.equalsIgnoreCase(doctor.getStatus())) {
            throw new StepFailure(HttpStatus.BAD_REQUEST, "Bác sĩ đang tạm ngưng hoạt động, không thể đặt lịch");
        }

        // 4. Kiểm tra lịch làm việc khả dụng của bác sĩ trong ngày
        List<ClinicWorkScheduleDto> schedules = callClinicRead(
                "getAvailableSchedulesByDoctor",
                "Không tìm thấy lịch làm việc của bác sĩ ID: " + request.getDoctorId(),
                () -> clinicServiceClient.getAvailableSchedulesByDoctor(request.getDoctorId(), request.getAppointmentDate())
        );

        ClinicWorkScheduleDto matchingSchedule = (schedules == null ? List.<ClinicWorkScheduleDto>of() : schedules)
                .stream()
                .filter(ws -> SCHEDULE_AVAILABLE.equalsIgnoreCase(ws.getStatus()))
                .filter(ws -> ws.getStartTime() != null && ws.getEndTime() != null)
                .filter(ws -> !request.getStartTime().isBefore(ws.getStartTime())
                        && !request.getEndTime().isAfter(ws.getEndTime()))
                .findFirst()
                .orElseThrow(() -> new StepFailure(
                        HttpStatus.BAD_REQUEST,
                        "Bác sĩ chưa có lịch làm việc khả dụng cho khung giờ "
                                + request.getStartTime() + " - " + request.getEndTime()
                                + " ngày " + request.getAppointmentDate()
                ));

        // 5. Kiểm tra khung giờ còn trống của bác sĩ
        List<ClinicAppointmentResponse> doctorAppointments = callClinicRead(
                "getDoctorAppointments",
                "Không thể kiểm tra danh sách lịch khám của bác sĩ",
                () -> clinicServiceClient.getAppointments(null, request.getDoctorId(), request.getAppointmentDate())
        );
        long doctorOverlaps = countOverlaps(doctorAppointments, request.getStartTime(), request.getEndTime());
        int maxBookings = matchingSchedule.getMaxBookings() != null ? matchingSchedule.getMaxBookings() : 1;
        if (doctorOverlaps >= maxBookings) {
            throw new StepFailure(
                    HttpStatus.CONFLICT,
                    "Khung giờ " + request.getStartTime() + " - " + request.getEndTime()
                            + " ngày " + request.getAppointmentDate() + " của bác sĩ đã có lịch đặt trùng"
            );
        }

        // 6. Kiểm tra bệnh nhân không bị trùng lịch cùng khung giờ
        List<ClinicAppointmentResponse> patientAppointments = callClinicRead(
                "getPatientAppointments",
                "Không thể kiểm tra danh sách lịch khám của bệnh nhân",
                () -> clinicServiceClient.getAppointments(request.getPatientId(), null, request.getAppointmentDate())
        );
        long patientOverlaps = countOverlaps(patientAppointments, request.getStartTime(), request.getEndTime());
        if (patientOverlaps > 0) {
            throw new StepFailure(
                    HttpStatus.CONFLICT,
                    "Bệnh nhân đã có lịch khám khác trùng khung giờ "
                            + request.getStartTime() + " - " + request.getEndTime()
                            + " ngày " + request.getAppointmentDate()
            );
        }
    }

    private long countOverlaps(
            List<ClinicAppointmentResponse> appointments,
            LocalTime startTime,
            LocalTime endTime) {
        if (appointments == null || appointments.isEmpty()) {
            return 0;
        }
        return appointments.stream()
                .filter(a -> !APPOINTMENT_CANCELLED.equalsIgnoreCase(a.getStatus()))
                .filter(a -> a.getStartTime() != null && a.getEndTime() != null)
                .filter(a -> a.getStartTime().isBefore(endTime) && a.getEndTime().isAfter(startTime))
                .count();
    }

    // ==================== BƯỚC 2B: CREATE APPOINTMENT ====================

    private ClinicAppointmentResponse createPendingAppointment(BookingRequest request) {
        ClinicAppointmentRequest clinicRequest = new ClinicAppointmentRequest();
        clinicRequest.setPatientId(request.getPatientId());
        clinicRequest.setDoctorId(request.getDoctorId());
        clinicRequest.setAppointmentDate(request.getAppointmentDate());
        clinicRequest.setStartTime(request.getStartTime());
        clinicRequest.setEndTime(request.getEndTime());
        clinicRequest.setReason(request.getReason());

        try {
            return clinicServiceClient.createAppointment(clinicRequest);
        } catch (FeignException ex) {
            throw mapFeignException("Clinic Service", "tạo lịch khám", ex);
        }
    }

    // ==================== BƯỚC 3: CREATE INVOICE ====================

    private BillingInvoiceResponse createInvoiceForAppointment(BookingRequest request, Long appointmentId) {
        BillingInvoiceRequest invoiceRequest = new BillingInvoiceRequest();
        invoiceRequest.setInvoiceCode(StringUtils.hasText(request.getInvoiceCode()) ? request.getInvoiceCode().trim() : null);
        invoiceRequest.setPatientId(request.getPatientId());
        invoiceRequest.setAppointmentId(appointmentId);
        invoiceRequest.setIncludeConsultationFee(true);
        invoiceRequest.setDiscountAmount(request.getDiscountAmount() != null ? request.getDiscountAmount() : BigDecimal.ZERO);

        try {
            return billingServiceClient.createInvoice(invoiceRequest);
        } catch (FeignException ex) {
            throw mapFeignException("Billing Service", "tạo hóa đơn", ex);
        }
    }

    // ==================== BƯỚC 4: PROCESS PAYMENT ====================

    private BillingPaymentResponse processInvoicePayment(
            BookingRequest request,
            BillingInvoiceResponse invoice,
            String normalizedPaymentStatus) {
        BigDecimal amountToPay = request.getPaymentAmount() != null
                ? request.getPaymentAmount()
                : invoice.getFinalAmount();

        BillingPaymentRequest paymentRequest = new BillingPaymentRequest();
        paymentRequest.setInvoiceId(invoice.getId());
        paymentRequest.setPaymentMethod(request.getPaymentMethod().trim().toUpperCase());
        paymentRequest.setAmount(amountToPay);
        paymentRequest.setPaymentStatus(normalizedPaymentStatus);
        paymentRequest.setTransactionReference(
                StringUtils.hasText(request.getTransactionReference()) ? request.getTransactionReference().trim() : null
        );

        try {
            return billingServiceClient.processPayment(paymentRequest);
        } catch (FeignException ex) {
            throw mapFeignException("Billing Service", "xử lý thanh toán", ex);
        }
    }

    // ==================== BƯỚC 5: CONFIRM APPOINTMENT ====================

    private ClinicAppointmentResponse confirmAppointmentWithRetry(Long appointmentId) {
        try {
            return safeRetryExecutor.execute("confirmAppointment-" + appointmentId,
                    () -> clinicServiceClient.confirmAppointment(appointmentId));
        } catch (FeignException ex) {
            // Nếu retry gặp trường hợp lịch khám đã được xác nhận ở lần gọi trước đó
            String detail = extractDownstreamMessage(ex);
            if (ex.status() == 400 && detail != null && detail.contains("CONFIRMED")) {
                try {
                    return clinicServiceClient.getAppointmentById(appointmentId);
                } catch (FeignException ignored) {
                    // Rơi xuống mapping lỗi bên dưới
                }
            }
            throw mapFeignException("Clinic Service", "xác nhận lịch khám", ex);
        }
    }

    // ==================== BƯỚC 6: COMPENSATION ====================

    private SagaTransaction compensateAndFail(
            Long sagaId,
            String sagaCode,
            Long appointmentId,
            Long invoiceId,
            Long paymentId,
            boolean paymentSucceededInBilling,
            boolean appointmentConfirmed,
            String failureReason) {

        boolean needsCompensation = (invoiceId != null) || (appointmentId != null && !appointmentConfirmed);
        List<String> compensationLogs = new ArrayList<>();

        if (needsCompensation) {
            log.warn("[Saga {}] Bắt đầu Compensation do lỗi: {}", sagaCode, failureReason);
            sagaStateService.markCompensating(sagaId, failureReason);

            // 1. Xử lý bù trừ Hóa đơn (theo quy tắc nghiệp vụ của Billing Service)
            if (invoiceId != null) {
                if (paymentSucceededInBilling) {
                    // Không xóa lịch sử thanh toán, không tự hoàn tiền khi hệ thống chưa hỗ trợ
                    String note = "Hóa đơn ID " + invoiceId + " đã phát sinh giao dịch thanh toán thành công"
                            + (paymentId != null ? " (paymentId=" + paymentId + ")" : "")
                            + " -> giữ nguyên hóa đơn và lịch sử giao dịch để đối soát/hoàn tiền thủ công.";
                    compensationLogs.add(note);
                    log.warn("[Saga {}] {}", sagaCode, note);
                } else {
                    compensationLogs.add(compensateInvoice(sagaCode, invoiceId));
                }
            }

            // 2. Xử lý bù trừ Lịch khám (hủy Appointment đang ở trạng thái PENDING)
            if (appointmentId != null && !appointmentConfirmed) {
                compensationLogs.add(compensateAppointment(sagaCode, appointmentId));
            }
        } else {
            compensationLogs.add("Chưa có tài nguyên nào cần bù trừ (lỗi xảy ra ở bước kiểm tra trước khi tạo dữ liệu).");
        }

        String summary = String.join(" | ", compensationLogs);
        log.info("[Saga {}] Hoàn tất xử lý lỗi -> FAILED. Compensation: {}", sagaCode, summary);
        return sagaStateService.markFailed(sagaId, failureReason, summary);
    }

    private String compensateInvoice(String sagaCode, Long invoiceId) {
        try {
            safeRetryExecutor.execute("cancelInvoice-" + invoiceId,
                    () -> billingServiceClient.cancelInvoice(invoiceId));
            String msg = "Đã hủy hóa đơn ID " + invoiceId + " (CANCELLED), giữ nguyên lịch sử giao dịch thanh toán (nếu có).";
            log.info("[Saga {}] {}", sagaCode, msg);
            return msg;
        } catch (FeignException ex) {
            String detail = extractDownstreamMessage(ex);
            if (ex.status() == 400 && detail != null && detail.contains("đã được hủy trước đó")) {
                return "Hóa đơn ID " + invoiceId + " đã ở trạng thái CANCELLED trước đó.";
            }
            String warn = "Không thể hủy hóa đơn ID " + invoiceId + " tại Billing Service (" + formatFeignError(ex)
                    + ") - cần kiểm tra thủ công.";
            log.error("[Saga {}] {}", sagaCode, warn);
            return warn;
        } catch (RuntimeException ex) {
            String warn = "Lỗi khi hủy hóa đơn ID " + invoiceId + ": " + ex.getMessage();
            log.error("[Saga {}] {}", sagaCode, warn);
            return warn;
        }
    }

    private String compensateAppointment(String sagaCode, Long appointmentId) {
        try {
            safeRetryExecutor.execute("cancelAppointment-" + appointmentId,
                    () -> clinicServiceClient.cancelAppointment(appointmentId));
            String msg = "Đã hủy lịch khám chờ xác nhận ID " + appointmentId + " (CANCELLED).";
            log.info("[Saga {}] {}", sagaCode, msg);
            return msg;
        } catch (FeignException ex) {
            String detail = extractDownstreamMessage(ex);
            if (ex.status() == 400 && detail != null && detail.contains("đã được hủy trước đó")) {
                return "Lịch khám ID " + appointmentId + " đã ở trạng thái CANCELLED trước đó.";
            }
            String warn = "Không thể hủy lịch khám ID " + appointmentId + " tại Clinic Service (" + formatFeignError(ex)
                    + ") - cần kiểm tra thủ công.";
            log.error("[Saga {}] {}", sagaCode, warn);
            return warn;
        } catch (RuntimeException ex) {
            String warn = "Lỗi khi hủy lịch khám ID " + appointmentId + ": " + ex.getMessage();
            log.error("[Saga {}] {}", sagaCode, warn);
            return warn;
        }
    }

    // ==================== HELPERS ====================

    private <T> T callClinicRead(String opName, String notFoundFallback, java.util.function.Supplier<T> call) {
        try {
            return safeRetryExecutor.execute(opName, call);
        } catch (FeignException.NotFound ex) {
            String detail = extractDownstreamMessage(ex);
            throw new StepFailure(HttpStatus.NOT_FOUND, StringUtils.hasText(detail) ? detail : notFoundFallback);
        } catch (FeignException ex) {
            throw mapFeignException("Clinic Service", opName, ex);
        }
    }

    private StepFailure mapFeignException(String serviceName, String action, FeignException ex) {
        int status = ex.status();
        String detail = extractDownstreamMessage(ex);

        if (status <= 0 || status == 503 || status == 504 || status == 502) {
            return new StepFailure(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Không thể kết nối " + serviceName + " khi " + action + " (dịch vụ tạm thời gián đoạn hoặc quá thời gian phản hồi)"
            );
        }
        if (status == 404) {
            return new StepFailure(
                    HttpStatus.NOT_FOUND,
                    StringUtils.hasText(detail) ? detail : "Không tìm thấy dữ liệu tại " + serviceName + " khi " + action
            );
        }
        if (status == 409) {
            return new StepFailure(
                    HttpStatus.CONFLICT,
                    StringUtils.hasText(detail) ? detail : "Xung đột dữ liệu tại " + serviceName + " khi " + action
            );
        }
        if (status == 400) {
            return new StepFailure(
                    HttpStatus.BAD_REQUEST,
                    StringUtils.hasText(detail) ? detail : "Dữ liệu không hợp lệ tại " + serviceName + " khi " + action
            );
        }
        return new StepFailure(
                HttpStatus.SERVICE_UNAVAILABLE,
                serviceName + " trả về lỗi (HTTP " + status + ") khi " + action
                        + (StringUtils.hasText(detail) ? ": " + detail : "")
        );
    }

    private String formatFeignError(FeignException ex) {
        String detail = extractDownstreamMessage(ex);
        if (StringUtils.hasText(detail)) {
            return "HTTP " + ex.status() + " - " + detail;
        }
        return ex.status() <= 0 ? "mất kết nối/timeout" : "HTTP " + ex.status();
    }

    private String extractDownstreamMessage(FeignException ex) {
        String body = ex.contentUTF8();
        if (!StringUtils.hasText(body)) {
            return null;
        }
        Matcher matcher = JSON_MESSAGE_PATTERN.matcher(body);
        if (matcher.find()) {
            return matcher.group(1)
                    .replace("\\\"", "\"")
                    .replace("\\\\", "\\");
        }
        return null;
    }

    private String validatePaymentStatusInput(String rawPaymentStatus) {
        String normalized = rawPaymentStatus != null ? rawPaymentStatus.trim().toUpperCase() : "";
        if (!ALLOWED_PAYMENT_STATUSES.contains(normalized)) {
            throw new BadRequestException(
                    "Trạng thái thanh toán (paymentStatus) không hợp lệ: '" + rawPaymentStatus
                            + "'. Chỉ chấp nhận: SUCCESS, FAILED hoặc PENDING"
            );
        }
        return normalized;
    }

    private String resolveIdempotencyKey(String headerKey, String bodyKey) {
        if (StringUtils.hasText(headerKey)) {
            return headerKey.trim();
        }
        if (StringUtils.hasText(bodyKey)) {
            return bodyKey.trim();
        }
        return null;
    }

    private BookingResponse handleDuplicateRequest(SagaTransaction existing) {
        if (existing.getCurrentStatus() == SagaStatus.COMPLETED) {
            ClinicAppointmentResponse appt = fetchAppointmentQuietly(existing.getAppointmentId());
            BillingInvoiceResponse inv = fetchInvoiceByIdQuietly(existing.getInvoiceId());
            return buildSuccessResponse(existing, appt, inv, null, true);
        }
        if (existing.getCurrentStatus() == SagaStatus.FAILED) {
            throw new SagaExecutionException(
                    HttpStatus.CONFLICT,
                    "Yêu cầu trùng khóa chống gửi lặp (" + existing.getIdempotencyKey()
                            + ") đã thất bại trước đó: " + existing.getFailureReason(),
                    existing
            );
        }
        throw new SagaExecutionException(
                HttpStatus.CONFLICT,
                "Yêu cầu đặt lịch với khóa '" + existing.getIdempotencyKey()
                        + "' đang được xử lý (trạng thái hiện tại: " + existing.getCurrentStatus() + ")",
                existing
        );
    }

    private ClinicAppointmentResponse fetchAppointmentQuietly(Long appointmentId) {
        if (appointmentId == null) {
            return null;
        }
        try {
            return clinicServiceClient.getAppointmentById(appointmentId);
        } catch (RuntimeException ex) {
            return null;
        }
    }

    private BillingInvoiceResponse fetchInvoiceByIdQuietly(Long invoiceId) {
        if (invoiceId == null) {
            return null;
        }
        try {
            return billingServiceClient.getInvoiceById(invoiceId);
        } catch (RuntimeException ex) {
            return null;
        }
    }

    private BillingInvoiceResponse fetchLatestInvoiceQuietly(BillingInvoiceResponse fallback) {
        if (fallback == null || fallback.getId() == null) {
            return fallback;
        }
        BillingInvoiceResponse latest = fetchInvoiceByIdQuietly(fallback.getId());
        return latest != null ? latest : fallback;
    }

    private BookingResponse buildSuccessResponse(
            SagaTransaction saga,
            ClinicAppointmentResponse appointment,
            BillingInvoiceResponse invoice,
            BillingPaymentResponse payment,
            boolean idempotentReplay) {
        BookingResponse response = new BookingResponse();
        response.setSagaId(saga.getId());
        response.setSagaCode(saga.getSagaCode());
        response.setSagaStatus(saga.getCurrentStatus());
        response.setIdempotentReplay(idempotentReplay);
        response.setMessage(idempotentReplay
                ? "Yêu cầu trùng khóa chống gửi lặp - trả về kết quả đặt lịch đã hoàn tất trước đó"
                : "Đặt lịch khám, tạo hóa đơn, thanh toán và xác nhận lịch khám thành công");
        response.setPatientId(saga.getPatientId());
        response.setDoctorId(saga.getDoctorId());
        response.setAppointmentId(saga.getAppointmentId());
        response.setInvoiceId(saga.getInvoiceId());
        response.setPaymentId(saga.getPaymentId());
        response.setAppointment(appointment);
        response.setInvoice(invoice);
        response.setPayment(payment);
        response.setFailureReason(saga.getFailureReason());
        response.setCompensationDetails(saga.getCompensationDetails());
        response.setCreatedAt(saga.getCreatedAt());
        response.setUpdatedAt(saga.getUpdatedAt());
        return response;
    }

    private SagaTransactionResponse convertToSagaResponse(SagaTransaction saga) {
        SagaTransactionResponse response = new SagaTransactionResponse();
        response.setId(saga.getId());
        response.setSagaCode(saga.getSagaCode());
        response.setIdempotencyKey(saga.getIdempotencyKey());
        response.setPatientId(saga.getPatientId());
        response.setDoctorId(saga.getDoctorId());
        response.setAppointmentId(saga.getAppointmentId());
        response.setInvoiceId(saga.getInvoiceId());
        response.setPaymentId(saga.getPaymentId());
        response.setCurrentStatus(saga.getCurrentStatus());
        response.setFailureReason(saga.getFailureReason());
        response.setCompensationDetails(saga.getCompensationDetails());
        response.setCreatedAt(saga.getCreatedAt());
        response.setUpdatedAt(saga.getUpdatedAt());
        return response;
    }

    private static class StepFailure extends RuntimeException {
        private final HttpStatus httpStatus;
        private final String reason;

        private StepFailure(HttpStatus httpStatus, String reason) {
            super(reason);
            this.httpStatus = httpStatus;
            this.reason = reason;
        }
    }
}
