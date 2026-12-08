package com.example.clinic_service.service;

import com.example.clinic_service.dto.DoctorRequest;
import com.example.clinic_service.dto.DoctorResponse;
import com.example.clinic_service.entity.Doctor;
import com.example.clinic_service.entity.Specialty;
import com.example.clinic_service.exception.ConflictException;
import com.example.clinic_service.exception.ResourceNotFoundException;
import com.example.clinic_service.repository.DoctorRepository;
import com.example.clinic_service.repository.SpecialtyRepository;
import com.example.clinic_service.repository.WorkScheduleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.List;

@Service
@Transactional
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final SpecialtyRepository specialtyRepository;
    private final WorkScheduleRepository workScheduleRepository;

    public DoctorService(
            DoctorRepository doctorRepository,
            SpecialtyRepository specialtyRepository,
            WorkScheduleRepository workScheduleRepository) {
        this.doctorRepository = doctorRepository;
        this.specialtyRepository = specialtyRepository;
        this.workScheduleRepository = workScheduleRepository;
    }

    /** Lấy danh sách bác sĩ, hỗ trợ lọc theo specialtyId và status. */
    @Transactional(readOnly = true)
    public List<DoctorResponse> getAllDoctors(Long specialtyId, String status) {
        List<Doctor> doctors;
        boolean hasSpecialty = specialtyId != null;
        boolean hasStatus = StringUtils.hasText(status);

        if (hasSpecialty && hasStatus) {
            doctors = doctorRepository.findBySpecialtyIdAndStatusIgnoreCase(specialtyId, status.trim().toUpperCase());
        } else if (hasSpecialty) {
            doctors = doctorRepository.findBySpecialtyId(specialtyId);
        } else if (hasStatus) {
            doctors = doctorRepository.findByStatusIgnoreCase(status.trim().toUpperCase());
        } else {
            doctors = doctorRepository.findAll();
        }

        return doctors.stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy toàn bộ danh sách bác sĩ. */
    @Transactional(readOnly = true)
    public List<DoctorResponse> getAllDoctors() {
        return getAllDoctors(null, null);
    }

    /** Lấy danh sách bác sĩ thuộc một chuyên khoa. */
    @Transactional(readOnly = true)
    public List<DoctorResponse> getDoctorsBySpecialty(Long specialtyId, String status) {
        if (!specialtyRepository.existsById(specialtyId)) {
            throw new ResourceNotFoundException("Không tìm thấy chuyên khoa ID: " + specialtyId);
        }
        return getAllDoctors(specialtyId, status);
    }

    /** Lấy bác sĩ theo ID. */
    @Transactional(readOnly = true)
    public DoctorResponse getDoctorById(Long id) {
        Doctor doctor = findDoctorOrThrow(id);
        return convertToResponse(doctor);
    }

    /** Lấy bác sĩ theo userId. */
    @Transactional(readOnly = true)
    public DoctorResponse getDoctorByUserId(Long userId) {
        Doctor doctor = doctorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bác sĩ với userId: " + userId));
        return convertToResponse(doctor);
    }

    /** Thêm mới bác sĩ. */
    public DoctorResponse createDoctor(DoctorRequest request) {
        String normalizedEmail = normalizeEmail(request.getEmail());

        if (doctorRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("Email bác sĩ đã tồn tại: " + normalizedEmail);
        }
        if (request.getUserId() != null && doctorRepository.existsByUserId(request.getUserId())) {
            throw new ConflictException("Tài khoản userId " + request.getUserId() + " đã được gán cho bác sĩ khác");
        }

        Specialty specialty = findSpecialtyOrThrow(request.getSpecialtyId());

        Doctor doctor = new Doctor();
        applyRequest(doctor, request, specialty, normalizedEmail, 0, BigDecimal.ZERO, "ACTIVE");

        Doctor savedDoctor = doctorRepository.save(doctor);
        return convertToResponse(savedDoctor);
    }

    /** Cập nhật thông tin bác sĩ. */
    public DoctorResponse updateDoctor(Long id, DoctorRequest request) {
        Doctor doctor = findDoctorOrThrow(id);
        String normalizedEmail = normalizeEmail(request.getEmail());

        if (doctorRepository.existsByEmailIgnoreCaseAndIdNot(normalizedEmail, id)) {
            throw new ConflictException("Email bác sĩ đã tồn tại: " + normalizedEmail);
        }
        if (request.getUserId() != null && doctorRepository.existsByUserIdAndIdNot(request.getUserId(), id)) {
            throw new ConflictException("Tài khoản userId " + request.getUserId() + " đã được gán cho bác sĩ khác");
        }

        Specialty specialty = findSpecialtyOrThrow(request.getSpecialtyId());

        Integer fallbackExp = doctor.getExperienceYears() != null ? doctor.getExperienceYears() : 0;
        BigDecimal fallbackFee = doctor.getConsultationFee() != null ? doctor.getConsultationFee() : BigDecimal.ZERO;
        String fallbackStatus = StringUtils.hasText(doctor.getStatus()) ? doctor.getStatus() : "ACTIVE";

        applyRequest(doctor, request, specialty, normalizedEmail, fallbackExp, fallbackFee, fallbackStatus);

        Doctor updatedDoctor = doctorRepository.save(doctor);
        return convertToResponse(updatedDoctor);
    }

    /** Xóa bác sĩ nếu chưa có lịch làm việc. */
    public void deleteDoctor(Long id) {
        Doctor doctor = findDoctorOrThrow(id);
        if (workScheduleRepository.existsByDoctorId(id)) {
            throw new ConflictException("Không thể xóa bác sĩ đang có lịch làm việc");
        }
        doctorRepository.delete(doctor);
    }

    private Doctor findDoctorOrThrow(Long id) {
        return doctorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bác sĩ ID: " + id));
    }

    private Specialty findSpecialtyOrThrow(Long specialtyId) {
        return specialtyRepository.findById(specialtyId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyên khoa ID: " + specialtyId));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }

    private void applyRequest(
            Doctor doctor,
            DoctorRequest request,
            Specialty specialty,
            String normalizedEmail,
            Integer fallbackExperience,
            BigDecimal fallbackFee,
            String fallbackStatus) {
        doctor.setUserId(request.getUserId());
        doctor.setSpecialty(specialty);
        doctor.setFullName(request.getFullName().trim());
        doctor.setEmail(normalizedEmail);
        doctor.setPhone(StringUtils.hasText(request.getPhone()) ? request.getPhone().trim() : null);
        doctor.setQualification(StringUtils.hasText(request.getQualification()) ? request.getQualification().trim() : null);
        doctor.setExperienceYears(request.getExperienceYears() != null ? request.getExperienceYears() : fallbackExperience);
        doctor.setConsultationFee(request.getConsultationFee() != null ? request.getConsultationFee() : fallbackFee);
        doctor.setAvatarUrl(StringUtils.hasText(request.getAvatarUrl()) ? request.getAvatarUrl().trim() : null);
        doctor.setBio(request.getBio());
        doctor.setStatus(StringUtils.hasText(request.getStatus())
                ? request.getStatus().trim().toUpperCase()
                : fallbackStatus);
    }

    private DoctorResponse convertToResponse(Doctor doctor) {
        DoctorResponse response = new DoctorResponse();
        response.setId(doctor.getId());
        response.setUserId(doctor.getUserId());

        response.setSpecialtyId(doctor.getSpecialty().getId());
        response.setSpecialtyCode(doctor.getSpecialty().getCode());
        response.setSpecialtyName(doctor.getSpecialty().getName());

        response.setFullName(doctor.getFullName());
        response.setEmail(doctor.getEmail());
        response.setPhone(doctor.getPhone());
        response.setQualification(doctor.getQualification());

        response.setExperienceYears(doctor.getExperienceYears());
        response.setConsultationFee(doctor.getConsultationFee());

        response.setAvatarUrl(doctor.getAvatarUrl());
        response.setBio(doctor.getBio());
        response.setStatus(doctor.getStatus());

        response.setCreatedAt(doctor.getCreatedAt());
        response.setUpdatedAt(doctor.getUpdatedAt());
        return response;
    }
}
