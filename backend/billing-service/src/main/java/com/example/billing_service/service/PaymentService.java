package com.example.billing_service.service;

import com.example.billing_service.dto.PaymentRequest;
import com.example.billing_service.dto.PaymentResponse;
import com.example.billing_service.entity.Invoice;
import com.example.billing_service.entity.InvoiceStatus;
import com.example.billing_service.entity.Payment;
import com.example.billing_service.entity.PaymentStatus;
import com.example.billing_service.exception.BadRequestException;
import com.example.billing_service.exception.ConflictException;
import com.example.billing_service.exception.ResourceNotFoundException;
import com.example.billing_service.repository.InvoiceRepository;
import com.example.billing_service.repository.PaymentRepository;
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
public class PaymentService {

    private static final DateTimeFormatter CODE_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final PaymentRepository paymentRepository;
    private final InvoiceRepository invoiceRepository;

    public PaymentService(PaymentRepository paymentRepository, InvoiceRepository invoiceRepository) {
        this.paymentRepository = paymentRepository;
        this.invoiceRepository = invoiceRepository;
    }

    /** Lấy danh sách toàn bộ giao dịch thanh toán (có thể lọc theo trạng thái). */
    @Transactional(readOnly = true)
    public List<PaymentResponse> getPayments(PaymentStatus status) {
        List<Payment> payments = status != null
                ? paymentRepository.findByPaymentStatusOrderByCreatedAtDescIdDesc(status)
                : paymentRepository.findAllByOrderByCreatedAtDescIdDesc();
        return payments.stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy lịch sử giao dịch của một hóa đơn. */
    @Transactional(readOnly = true)
    public List<PaymentResponse> getPaymentsByInvoice(Long invoiceId) {
        if (!invoiceRepository.existsById(invoiceId)) {
            throw new ResourceNotFoundException("Không tìm thấy hóa đơn ID: " + invoiceId);
        }
        return paymentRepository.findByInvoiceIdOrderByCreatedAtDescIdDesc(invoiceId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Xử lý giao dịch thanh toán (hỗ trợ ghi nhận cả SUCCESS và FAILED, chống thanh toán trùng). */
    public PaymentResponse processPayment(PaymentRequest request) {
        // Khóa bi quan hóa đơn để tránh 2 giao dịch thanh toán trùng chạy song song
        Invoice invoice = invoiceRepository.findByIdForUpdate(request.getInvoiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hóa đơn ID: " + request.getInvoiceId()));

        if (invoice.getStatus() == InvoiceStatus.CANCELLED) {
            throw new BadRequestException("Hóa đơn đã bị hủy, không thể thực hiện thanh toán");
        }
        if (invoice.getStatus() == InvoiceStatus.PAID) {
            throw new ConflictException("Hóa đơn " + invoice.getInvoiceCode() + " đã được thanh toán đầy đủ, không thể thanh toán trùng");
        }

        String normalizedTxRef = StringUtils.hasText(request.getTransactionReference())
                ? request.getTransactionReference().trim()
                : null;
        if (normalizedTxRef != null && paymentRepository.existsByTransactionReferenceIgnoreCase(normalizedTxRef)) {
            throw new ConflictException("Mã tham chiếu giao dịch '" + normalizedTxRef + "' đã tồn tại");
        }

        PaymentStatus targetStatus = request.getPaymentStatus() != null
                ? request.getPaymentStatus()
                : PaymentStatus.SUCCESS;

        if (targetStatus == PaymentStatus.REFUNDED) {
            throw new BadRequestException("Không thể tạo giao dịch mới với trạng thái REFUNDED");
        }

        BigDecimal paidSoFar = paymentRepository.findByInvoiceIdOrderByCreatedAtDescIdDesc(invoice.getId()).stream()
                .filter(p -> p.getPaymentStatus() == PaymentStatus.SUCCESS)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal remaining = invoice.getFinalAmount().subtract(paidSoFar);
        if (targetStatus == PaymentStatus.SUCCESS) {
            if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
                throw new ConflictException("Hóa đơn không còn số dư cần thanh toán");
            }
            if (request.getAmount().compareTo(remaining) > 0) {
                throw new BadRequestException("Số tiền thanh toán (" + request.getAmount()
                        + ") vượt quá số tiền còn lại (" + remaining + ")");
            }
        }

        Payment payment = new Payment();
        payment.setInvoice(invoice);
        payment.setPaymentCode(generatePaymentCode());
        payment.setPaymentMethod(request.getPaymentMethod().trim().toUpperCase());
        payment.setAmount(request.getAmount());
        payment.setPaymentStatus(targetStatus);
        payment.setTransactionReference(normalizedTxRef);

        if (targetStatus == PaymentStatus.SUCCESS) {
            payment.setPaidAt(LocalDateTime.now());
            BigDecimal newPaidTotal = paidSoFar.add(request.getAmount());
            if (newPaidTotal.compareTo(invoice.getFinalAmount()) >= 0) {
                invoice.setStatus(InvoiceStatus.PAID);
            } else {
                invoice.setStatus(InvoiceStatus.PARTIALLY_PAID);
            }
            invoiceRepository.save(invoice);
        }

        // Lưu lại cả giao dịch FAILED để không mất lịch sử thanh toán thất bại
        Payment saved = paymentRepository.save(payment);
        return convertToResponse(saved);
    }

    private String generatePaymentCode() {
        String datePart = LocalDateTime.now().format(CODE_DATE_FMT);
        String randomPart = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "PAY-" + datePart + "-" + randomPart;
    }

    private PaymentResponse convertToResponse(Payment payment) {
        PaymentResponse response = new PaymentResponse();
        response.setId(payment.getId());
        response.setInvoiceId(payment.getInvoice().getId());
        response.setInvoiceCode(payment.getInvoice().getInvoiceCode());
        response.setInvoiceStatus(payment.getInvoice().getStatus());
        response.setPaymentCode(payment.getPaymentCode());
        response.setPaymentMethod(payment.getPaymentMethod());
        response.setAmount(payment.getAmount());
        response.setPaymentStatus(payment.getPaymentStatus());
        response.setTransactionReference(payment.getTransactionReference());
        response.setPaidAt(payment.getPaidAt());
        response.setCreatedAt(payment.getCreatedAt());
        response.setUpdatedAt(payment.getUpdatedAt());
        return response;
    }
}
