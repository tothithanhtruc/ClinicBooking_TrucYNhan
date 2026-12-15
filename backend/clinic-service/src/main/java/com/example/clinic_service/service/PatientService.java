package com.example.clinic_service.service;

import com.example.clinic_service.dto.PatientRequest;
import com.example.clinic_service.dto.PatientResponse;
import com.example.clinic_service.entity.Patient;
import com.example.clinic_service.exception.ConflictException;
import com.example.clinic_service.exception.ResourceNotFoundException;
import com.example.clinic_service.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
@Transactional
public class PatientService {

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_INACTIVE = "INACTIVE";

    private final PatientRepository patientRepository;

    public PatientService(PatientRepository patientRepository) {
        this.patientRepository = patientRepository;
    }

    /** Lấy danh sách hoặc tìm kiếm bệnh nhân theo tên, số điện thoại, email và trạng thái. */
    @Transactional(readOnly = true)
    public List<PatientResponse> getPatients(String keyword, String status) {
        String normalizedKeyword = StringUtils.hasText(keyword) ? keyword.trim() : null;
        String normalizedStatus = StringUtils.hasText(status) ? status.trim().toUpperCase() : null;
        return patientRepository.searchPatients(normalizedKeyword, normalizedStatus)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy chi tiết bệnh nhân theo ID. */
    @Transactional(readOnly = true)
    public PatientResponse getPatientById(Long id) {
        Patient patient = findPatientOrThrow(id);
        return convertToResponse(patient);
    }

    /** Thêm mới bệnh nhân. */
    public PatientResponse createPatient(PatientRequest request) {
        String normalizedPhone = request.getPhone().trim();
        String normalizedEmail = normalizeEmail(request.getEmail());

        if (patientRepository.existsByPhone(normalizedPhone)) {
            throw new ConflictException("Số điện thoại đã được đăng ký cho bệnh nhân khác: " + normalizedPhone);
        }
        if (normalizedEmail != null && patientRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("Email đã được đăng ký cho bệnh nhân khác: " + normalizedEmail);
        }
        if (request.getUserId() != null && patientRepository.existsByUserId(request.getUserId())) {
            throw new ConflictException("Tài khoản userId " + request.getUserId() + " đã được gán cho bệnh nhân khác");
        }

        Patient patient = new Patient();
        applyRequest(patient, request, normalizedPhone, normalizedEmail, STATUS_ACTIVE);

        Patient saved = patientRepository.save(patient);
        return convertToResponse(saved);
    }

    /** Cập nhật thông tin bệnh nhân. */
    public PatientResponse updatePatient(Long id, PatientRequest request) {
        Patient patient = findPatientOrThrow(id);
        String normalizedPhone = request.getPhone().trim();
        String normalizedEmail = normalizeEmail(request.getEmail());

        if (patientRepository.existsByPhoneAndIdNot(normalizedPhone, id)) {
            throw new ConflictException("Số điện thoại đã được đăng ký cho bệnh nhân khác: " + normalizedPhone);
        }
        if (normalizedEmail != null && patientRepository.existsByEmailIgnoreCaseAndIdNot(normalizedEmail, id)) {
            throw new ConflictException("Email đã được đăng ký cho bệnh nhân khác: " + normalizedEmail);
        }
        if (request.getUserId() != null && patientRepository.existsByUserIdAndIdNot(request.getUserId(), id)) {
            throw new ConflictException("Tài khoản userId " + request.getUserId() + " đã được gán cho bệnh nhân khác");
        }

        String fallbackStatus = StringUtils.hasText(patient.getStatus()) ? patient.getStatus() : STATUS_ACTIVE;
        applyRequest(patient, request, normalizedPhone, normalizedEmail, fallbackStatus);

        Patient updated = patientRepository.save(patient);
        return convertToResponse(updated);
    }

    /** Xóa mềm bệnh nhân (chuyển trạng thái sang INACTIVE). */
    public void deactivatePatient(Long id) {
        Patient patient = findPatientOrThrow(id);
        patient.setStatus(STATUS_INACTIVE);
        patientRepository.save(patient);
    }

    private Patient findPatientOrThrow(Long id) {
        return patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bệnh nhân ID: " + id));
    }

    private String normalizeEmail(String email) {
        return StringUtils.hasText(email) ? email.trim().toLowerCase() : null;
    }

    private void applyRequest(
            Patient patient,
            PatientRequest request,
            String normalizedPhone,
            String normalizedEmail,
            String fallbackStatus) {
        patient.setUserId(request.getUserId());
        patient.setFullName(request.getFullName().trim());
        patient.setDateOfBirth(request.getDateOfBirth());
        patient.setGender(StringUtils.hasText(request.getGender()) ? request.getGender().trim().toUpperCase() : null);
        patient.setPhone(normalizedPhone);
        patient.setEmail(normalizedEmail);
        patient.setAddress(StringUtils.hasText(request.getAddress()) ? request.getAddress().trim() : null);
        patient.setStatus(StringUtils.hasText(request.getStatus())
                ? request.getStatus().trim().toUpperCase()
                : fallbackStatus);
    }

    private PatientResponse convertToResponse(Patient patient) {
        PatientResponse response = new PatientResponse();
        response.setId(patient.getId());
        response.setUserId(patient.getUserId());
        response.setFullName(patient.getFullName());
        response.setDateOfBirth(patient.getDateOfBirth());
        response.setGender(patient.getGender());
        response.setPhone(patient.getPhone());
        response.setEmail(patient.getEmail());
        response.setAddress(patient.getAddress());
        response.setStatus(patient.getStatus());
        response.setCreatedAt(patient.getCreatedAt());
        response.setUpdatedAt(patient.getUpdatedAt());
        return response;
    }
}
