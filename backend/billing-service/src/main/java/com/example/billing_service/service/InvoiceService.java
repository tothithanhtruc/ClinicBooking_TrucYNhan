package com.example.billing_service.service;

import com.example.billing_service.client.ClinicServiceClient;
import com.example.billing_service.client.PharmacyServiceClient;
import com.example.billing_service.dto.ClinicAppointmentDto;
import com.example.billing_service.dto.InvoiceDetailRequest;
import com.example.billing_service.dto.InvoiceDetailResponse;
import com.example.billing_service.dto.InvoiceRequest;
import com.example.billing_service.dto.InvoiceResponse;
import com.example.billing_service.dto.PharmacyDispenseDto;
import com.example.billing_service.entity.Invoice;
import com.example.billing_service.entity.InvoiceDetail;
import com.example.billing_service.entity.InvoiceStatus;
import com.example.billing_service.entity.Payment;
import com.example.billing_service.entity.PaymentStatus;
import com.example.billing_service.exception.BadRequestException;
import com.example.billing_service.exception.ConflictException;
import com.example.billing_service.exception.DownstreamServiceException;
import com.example.billing_service.exception.ResourceNotFoundException;
import com.example.billing_service.repository.InvoiceDetailRepository;
import com.example.billing_service.repository.InvoiceRepository;
import com.example.billing_service.repository.PaymentRepository;
import feign.FeignException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class InvoiceService {

    private static final DateTimeFormatter CODE_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final InvoiceRepository invoiceRepository;
    private final InvoiceDetailRepository invoiceDetailRepository;
    private final PaymentRepository paymentRepository;
    private final ClinicServiceClient clinicServiceClient;
    private final PharmacyServiceClient pharmacyServiceClient;

    public InvoiceService(
            InvoiceRepository invoiceRepository,
            InvoiceDetailRepository invoiceDetailRepository,
            PaymentRepository paymentRepository,
            ClinicServiceClient clinicServiceClient,
            PharmacyServiceClient pharmacyServiceClient) {
        this.invoiceRepository = invoiceRepository;
        this.invoiceDetailRepository = invoiceDetailRepository;
        this.paymentRepository = paymentRepository;
        this.clinicServiceClient = clinicServiceClient;
        this.pharmacyServiceClient = pharmacyServiceClient;
    }

    /** Lấy danh sách hóa đơn với bộ lọc tùy chọn. */
    @Transactional(readOnly = true)
    public List<InvoiceResponse> getInvoices(Long patientId, Long appointmentId, InvoiceStatus status) {
        List<Invoice> baseList;
        if (patientId != null) {
            baseList = invoiceRepository.findByPatientIdOrderByIssuedAtDescIdDesc(patientId);
        } else if (appointmentId != null) {
            baseList = invoiceRepository.findByAppointmentIdOrderByIssuedAtDescIdDesc(appointmentId);
        } else if (status != null) {
            baseList = invoiceRepository.findByStatusOrderByIssuedAtDescIdDesc(status);
        } else {
            baseList = invoiceRepository.findAllByOrderByIssuedAtDescIdDesc();
        }

        return baseList.stream()
                .filter(i -> patientId == null || i.getPatientId().equals(patientId))
                .filter(i -> appointmentId == null || appointmentId.equals(i.getAppointmentId()))
                .filter(i -> status == null || i.getStatus() == status)
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy chi tiết một hóa đơn theo ID. */
    @Transactional(readOnly = true)
    public InvoiceResponse getInvoiceById(Long id) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hóa đơn ID: " + id));
        return convertToResponse(invoice);
    }

    /** Tìm danh sách hóa đơn theo bệnh nhân. */
    @Transactional(readOnly = true)
    public List<InvoiceResponse> getInvoicesByPatient(Long patientId) {
        return invoiceRepository.findByPatientIdOrderByIssuedAtDescIdDesc(patientId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Tạo mới hóa đơn (hỗ trợ nhập chi tiết trực tiếp hoặc tự lấy từ Clinic/Pharmacy qua OpenFeign). */
    public InvoiceResponse createInvoice(InvoiceRequest request) {
        String invoiceCode = resolveInvoiceCode(request.getInvoiceCode());

        Invoice invoice = new Invoice();
        invoice.setInvoiceCode(invoiceCode);
        invoice.setPatientId(request.getPatientId());
        invoice.setAppointmentId(request.getAppointmentId());
        invoice.setStatus(InvoiceStatus.UNPAID);
        invoice.setIssuedAt(LocalDateTime.now());

        if (request.isIncludeConsultationFee()) {
            if (request.getAppointmentId() == null) {
                throw new BadRequestException("Cần cung cấp appointmentId để tự động lấy phí khám từ Clinic Service");
            }
            addConsultationDetailFromClinic(invoice, request.getAppointmentId(), request.getPatientId());
        }

        if (request.getPrescriptionId() != null) {
            addMedicineDetailsFromPharmacy(invoice, request.getPrescriptionId());
        }

        if (request.getItems() != null) {
            for (InvoiceDetailRequest item : request.getItems()) {
                invoice.getDetails().add(buildDetail(invoice, item));
            }
        }

        BigDecimal discount = request.getDiscountAmount() != null ? request.getDiscountAmount() : BigDecimal.ZERO;
        recalculateAmounts(invoice, discount);

        Invoice saved = invoiceRepository.save(invoice);
        return convertToResponse(saved);
    }

    /** Thêm một hạng mục chi tiết vào hóa đơn hiện có và tự động tính lại tổng tiền. */
    public InvoiceResponse addInvoiceDetail(Long invoiceId, InvoiceDetailRequest itemRequest) {
        Invoice invoice = invoiceRepository.findByIdForUpdate(invoiceId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hóa đơn ID: " + invoiceId));

        if (invoice.getStatus() == InvoiceStatus.PAID || invoice.getStatus() == InvoiceStatus.CANCELLED) {
            throw new BadRequestException("Không thể thêm chi tiết vào hóa đơn đã ở trạng thái " + invoice.getStatus());
        }

        InvoiceDetail detail = buildDetail(invoice, itemRequest);
        invoice.getDetails().add(detail);

        recalculateAmounts(invoice, invoice.getDiscountAmount());
        Invoice saved = invoiceRepository.save(invoice);
        return convertToResponse(saved);
    }

    /** Hủy hóa đơn (chỉ cho phép khi chưa có giao dịch thanh toán thành công). */
    public InvoiceResponse cancelInvoice(Long invoiceId) {
        Invoice invoice = invoiceRepository.findByIdForUpdate(invoiceId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hóa đơn ID: " + invoiceId));

        if (invoice.getStatus() == InvoiceStatus.CANCELLED) {
            throw new BadRequestException("Hóa đơn đã được hủy trước đó");
        }
        if (invoice.getStatus() == InvoiceStatus.PAID) {
            throw new BadRequestException("Không thể hủy hóa đơn đã thanh toán hoàn tất");
        }

        BigDecimal paidAmount = calculatePaidAmount(invoice.getId());
        if (paidAmount.compareTo(BigDecimal.ZERO) > 0) {
            throw new BadRequestException("Không thể hủy hóa đơn đã phát sinh thanh toán thành công");
        }

        invoice.setStatus(InvoiceStatus.CANCELLED);
        return convertToResponse(invoiceRepository.save(invoice));
    }

    private void addConsultationDetailFromClinic(Invoice invoice, Long appointmentId, Long patientId) {
        ClinicAppointmentDto appointment;
        try {
            appointment = clinicServiceClient.getAppointmentById(appointmentId);
        } catch (FeignException.NotFound ex) {
            throw new ResourceNotFoundException("Không tìm thấy lịch khám ID " + appointmentId + " tại Clinic Service");
        } catch (FeignException ex) {
            throw new DownstreamServiceException("Không thể kết nối Clinic Service để lấy thông tin lịch khám");
        }

        if (appointment.getPatientId() != null && !appointment.getPatientId().equals(patientId)) {
            throw new BadRequestException("Lịch khám ID " + appointmentId + " không thuộc bệnh nhân ID " + patientId);
        }

        BigDecimal fee = appointment.getConsultationFee() != null ? appointment.getConsultationFee() : BigDecimal.ZERO;
        InvoiceDetail detail = new InvoiceDetail();
        detail.setInvoice(invoice);
        detail.setItemType("CONSULTATION");
        detail.setItemReferenceId(appointmentId);
        detail.setDescription("Phí khám chuyên khoa " + appointment.getSpecialtyName()
                + " - " + appointment.getDoctorName());
        detail.setQuantity(1);
        detail.setUnitPrice(fee);
        detail.setTotalPrice(fee);
        invoice.getDetails().add(detail);
    }

    private void addMedicineDetailsFromPharmacy(Invoice invoice, Long prescriptionId) {
        List<PharmacyDispenseDto> dispensedItems;
        try {
            dispensedItems = pharmacyServiceClient.getDispenseRecordsByPrescription(prescriptionId);
        } catch (FeignException ex) {
            throw new DownstreamServiceException("Không thể kết nối Pharmacy Service để lấy chi tiết thuốc đã xuất");
        }

        if (dispensedItems == null || dispensedItems.isEmpty()) {
            throw new BadRequestException("Đơn thuốc ID " + prescriptionId + " chưa có dữ liệu xuất thuốc tại Pharmacy Service");
        }

        for (PharmacyDispenseDto item : dispensedItems) {
            if (!"DISPENSED".equalsIgnoreCase(item.getStatus())) {
                continue;
            }
            InvoiceDetail detail = new InvoiceDetail();
            detail.setInvoice(invoice);
            detail.setItemType("MEDICINE");
            detail.setItemReferenceId(item.getId());
            detail.setDescription("Thuốc: " + item.getMedicineName() + " (" + item.getMedicineCode() + ")");
            detail.setQuantity(item.getQuantity());
            detail.setUnitPrice(item.getUnitPrice());
            detail.setTotalPrice(item.getTotalPrice());
            invoice.getDetails().add(detail);
        }
    }

    private InvoiceDetail buildDetail(Invoice invoice, InvoiceDetailRequest request) {
        BigDecimal total = request.getUnitPrice().multiply(BigDecimal.valueOf(request.getQuantity()));
        InvoiceDetail detail = new InvoiceDetail();
        detail.setInvoice(invoice);
        detail.setItemType(request.getItemType().trim().toUpperCase());
        detail.setItemReferenceId(request.getItemReferenceId());
        detail.setDescription(request.getDescription().trim());
        detail.setQuantity(request.getQuantity());
        detail.setUnitPrice(request.getUnitPrice());
        detail.setTotalPrice(total);
        return detail;
    }

    private void recalculateAmounts(Invoice invoice, BigDecimal discountAmount) {
        BigDecimal total = invoice.getDetails().stream()
                .map(InvoiceDetail::getTotalPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal safeDiscount = discountAmount != null ? discountAmount : BigDecimal.ZERO;
        if (safeDiscount.compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("Số tiền giảm giá không được âm");
        }
        if (safeDiscount.compareTo(total) > 0) {
            throw new BadRequestException("Số tiền giảm giá (" + safeDiscount + ") không được vượt quá tổng tiền (" + total + ")");
        }

        invoice.setTotalAmount(total);
        invoice.setDiscountAmount(safeDiscount);
        invoice.setFinalAmount(total.subtract(safeDiscount));
    }

    private String resolveInvoiceCode(String requestedCode) {
        if (StringUtils.hasText(requestedCode)) {
            String normalized = requestedCode.trim().toUpperCase();
            if (invoiceRepository.existsByInvoiceCodeIgnoreCase(normalized)) {
                throw new ConflictException("Mã hóa đơn đã tồn tại: " + normalized);
            }
            return normalized;
        }
        String datePart = LocalDateTime.now().format(CODE_DATE_FMT);
        String randomPart = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "INV-" + datePart + "-" + randomPart;
    }

    private BigDecimal calculatePaidAmount(Long invoiceId) {
        return paymentRepository.findByInvoiceIdOrderByCreatedAtDescIdDesc(invoiceId).stream()
                .filter(p -> p.getPaymentStatus() == PaymentStatus.SUCCESS)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private InvoiceResponse convertToResponse(Invoice invoice) {
        BigDecimal paidAmount = invoice.getId() != null ? calculatePaidAmount(invoice.getId()) : BigDecimal.ZERO;
        BigDecimal finalAmount = invoice.getFinalAmount() != null ? invoice.getFinalAmount() : BigDecimal.ZERO;
        BigDecimal remaining = finalAmount.subtract(paidAmount).max(BigDecimal.ZERO);

        List<InvoiceDetail> detailEntities = invoice.getDetails();
        if ((detailEntities == null || detailEntities.isEmpty()) && invoice.getId() != null) {
            detailEntities = invoiceDetailRepository.findByInvoiceIdOrderByIdAsc(invoice.getId());
        }

        List<InvoiceDetailResponse> detailResponses = detailEntities == null ? List.of() : detailEntities.stream()
                .map(d -> {
                    InvoiceDetailResponse dr = new InvoiceDetailResponse();
                    dr.setId(d.getId());
                    dr.setItemType(d.getItemType());
                    dr.setItemReferenceId(d.getItemReferenceId());
                    dr.setDescription(d.getDescription());
                    dr.setQuantity(d.getQuantity());
                    dr.setUnitPrice(d.getUnitPrice());
                    dr.setTotalPrice(d.getTotalPrice());
                    dr.setCreatedAt(d.getCreatedAt());
                    return dr;
                })
                .toList();

        InvoiceResponse response = new InvoiceResponse();
        response.setId(invoice.getId());
        response.setInvoiceCode(invoice.getInvoiceCode());
        response.setPatientId(invoice.getPatientId());
        response.setAppointmentId(invoice.getAppointmentId());
        response.setTotalAmount(invoice.getTotalAmount());
        response.setDiscountAmount(invoice.getDiscountAmount());
        response.setFinalAmount(finalAmount);
        response.setPaidAmount(paidAmount);
        response.setRemainingAmount(remaining);
        response.setStatus(invoice.getStatus());
        response.setIssuedAt(invoice.getIssuedAt());
        response.setCreatedAt(invoice.getCreatedAt());
        response.setUpdatedAt(invoice.getUpdatedAt());
        response.setDetails(detailResponses);
        return response;
    }
}
