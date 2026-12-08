package com.example.clinic_service.service;

import com.example.clinic_service.dto.SpecialtyRequest;
import com.example.clinic_service.dto.SpecialtyResponse;
import com.example.clinic_service.entity.Specialty;
import com.example.clinic_service.exception.ConflictException;
import com.example.clinic_service.exception.ResourceNotFoundException;
import com.example.clinic_service.repository.DoctorRepository;
import com.example.clinic_service.repository.SpecialtyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
@Transactional
public class SpecialtyService {

    private final SpecialtyRepository specialtyRepository;
    private final DoctorRepository doctorRepository;

    public SpecialtyService(
            SpecialtyRepository specialtyRepository,
            DoctorRepository doctorRepository) {
        this.specialtyRepository = specialtyRepository;
        this.doctorRepository = doctorRepository;
    }

    /** Lấy danh sách chuyên khoa, có thể lọc theo trạng thái. */
    @Transactional(readOnly = true)
    public List<SpecialtyResponse> getAllSpecialties(String status) {
        List<Specialty> specialties = StringUtils.hasText(status)
                ? specialtyRepository.findByStatusIgnoreCase(status.trim().toUpperCase())
                : specialtyRepository.findAll();
        return specialties.stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy tất cả chuyên khoa. */
    @Transactional(readOnly = true)
    public List<SpecialtyResponse> getAllSpecialties() {
        return getAllSpecialties(null);
    }

    /** Lấy chuyên khoa theo ID. */
    @Transactional(readOnly = true)
    public SpecialtyResponse getSpecialtyById(Long id) {
        Specialty specialty = findSpecialtyOrThrow(id);
        return convertToResponse(specialty);
    }

    /** Lấy chuyên khoa theo mã code. */
    @Transactional(readOnly = true)
    public SpecialtyResponse getSpecialtyByCode(String code) {
        Specialty specialty = specialtyRepository.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyên khoa mã: " + code));
        return convertToResponse(specialty);
    }

    /** Thêm mới chuyên khoa. */
    public SpecialtyResponse createSpecialty(SpecialtyRequest request) {
        String normalizedCode = normalizeCode(request.getCode());
        if (specialtyRepository.existsByCodeIgnoreCase(normalizedCode)) {
            throw new ConflictException("Mã chuyên khoa đã tồn tại: " + normalizedCode);
        }

        Specialty specialty = new Specialty();
        applyRequest(specialty, request, normalizedCode, "ACTIVE");

        Specialty saved = specialtyRepository.save(specialty);
        return convertToResponse(saved);
    }

    /** Cập nhật thông tin chuyên khoa. */
    public SpecialtyResponse updateSpecialty(Long id, SpecialtyRequest request) {
        Specialty specialty = findSpecialtyOrThrow(id);
        String normalizedCode = normalizeCode(request.getCode());

        if (specialtyRepository.existsByCodeIgnoreCaseAndIdNot(normalizedCode, id)) {
            throw new ConflictException("Mã chuyên khoa đã tồn tại: " + normalizedCode);
        }

        String fallbackStatus = StringUtils.hasText(specialty.getStatus()) ? specialty.getStatus() : "ACTIVE";
        applyRequest(specialty, request, normalizedCode, fallbackStatus);

        Specialty updated = specialtyRepository.save(specialty);
        return convertToResponse(updated);
    }

    /** Xóa chuyên khoa nếu không có bác sĩ trực thuộc. */
    public void deleteSpecialty(Long id) {
        Specialty specialty = findSpecialtyOrThrow(id);
        if (doctorRepository.existsBySpecialtyId(id)) {
            throw new ConflictException("Không thể xóa chuyên khoa đang có bác sĩ trực thuộc");
        }
        specialtyRepository.delete(specialty);
    }

    private Specialty findSpecialtyOrThrow(Long id) {
        return specialtyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyên khoa ID: " + id));
    }

    private String normalizeCode(String code) {
        return code.trim().toUpperCase();
    }

    private void applyRequest(Specialty specialty, SpecialtyRequest request, String normalizedCode, String fallbackStatus) {
        specialty.setCode(normalizedCode);
        specialty.setName(request.getName().trim());
        specialty.setDescription(request.getDescription());
        specialty.setIconUrl(StringUtils.hasText(request.getIconUrl()) ? request.getIconUrl().trim() : null);
        specialty.setStatus(StringUtils.hasText(request.getStatus())
                ? request.getStatus().trim().toUpperCase()
                : fallbackStatus);
    }

    private SpecialtyResponse convertToResponse(Specialty specialty) {
        SpecialtyResponse response = new SpecialtyResponse();
        response.setId(specialty.getId());
        response.setCode(specialty.getCode());
        response.setName(specialty.getName());
        response.setDescription(specialty.getDescription());
        response.setIconUrl(specialty.getIconUrl());
        response.setStatus(specialty.getStatus());
        response.setCreatedAt(specialty.getCreatedAt());
        response.setUpdatedAt(specialty.getUpdatedAt());
        return response;
    }
}
