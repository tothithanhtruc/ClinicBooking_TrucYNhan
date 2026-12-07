
package com.example.clinic_service.service;

import com.example.clinic_service.dto.DoctorRequest;
import com.example.clinic_service.dto.DoctorResponse;
import com.example.clinic_service.entity.Doctor;
import com.example.clinic_service.entity.Specialty;
import com.example.clinic_service.repository.DoctorRepository;
import com.example.clinic_service.repository.SpecialtyRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final SpecialtyRepository specialtyRepository;

    public DoctorService(
            DoctorRepository doctorRepository,
            SpecialtyRepository specialtyRepository) {
        this.doctorRepository = doctorRepository;
        this.specialtyRepository = specialtyRepository;
    }

    // Lấy danh sách bác sĩ
    @Transactional(readOnly = true)
    public List<DoctorResponse> getAllDoctors() {
        return doctorRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Lấy bác sĩ theo ID
    @Transactional(readOnly = true)
    public DoctorResponse getDoctorById(Long id) {
        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Không tìm thấy bác sĩ ID: " + id));

        return convertToResponse(doctor);
    }

    // Thêm bác sĩ
    public DoctorResponse createDoctor(DoctorRequest request) {

        if (doctorRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email bác sĩ đã tồn tại");
        }

        Specialty specialty = specialtyRepository.findById(request.getSpecialtyId())
                .orElseThrow(() ->
                        new RuntimeException("Không tìm thấy chuyên khoa"));

        Doctor doctor = new Doctor();

        doctor.setUserId(request.getUserId());
        doctor.setSpecialty(specialty);
        doctor.setFullName(request.getFullName());
        doctor.setEmail(request.getEmail());
        doctor.setPhone(request.getPhone());
        doctor.setQualification(request.getQualification());
        doctor.setExperienceYears(request.getExperienceYears());
        doctor.setConsultationFee(request.getConsultationFee());
        doctor.setAvatarUrl(request.getAvatarUrl());
        doctor.setBio(request.getBio());
        doctor.setStatus(request.getStatus());

        Doctor savedDoctor = doctorRepository.save(doctor);

        return convertToResponse(savedDoctor);
    }

    // Cập nhật bác sĩ
    public DoctorResponse updateDoctor(Long id, DoctorRequest request) {

        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Không tìm thấy bác sĩ ID: " + id));

        if (doctorRepository.existsByEmail(request.getEmail())
                && !doctor.getEmail().equalsIgnoreCase(request.getEmail())) {
            throw new RuntimeException("Email bác sĩ đã tồn tại");
        }

        Specialty specialty = specialtyRepository.findById(request.getSpecialtyId())
                .orElseThrow(() ->
                        new RuntimeException("Không tìm thấy chuyên khoa"));

        doctor.setUserId(request.getUserId());
        doctor.setSpecialty(specialty);
        doctor.setFullName(request.getFullName());
        doctor.setEmail(request.getEmail());
        doctor.setPhone(request.getPhone());
        doctor.setQualification(request.getQualification());
        doctor.setExperienceYears(request.getExperienceYears());
        doctor.setConsultationFee(request.getConsultationFee());
        doctor.setAvatarUrl(request.getAvatarUrl());
        doctor.setBio(request.getBio());
        doctor.setStatus(request.getStatus());

        Doctor updatedDoctor = doctorRepository.save(doctor);

        return convertToResponse(updatedDoctor);
    }

    // Xóa bác sĩ
    public void deleteDoctor(Long id) {

        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Không tìm thấy bác sĩ ID: " + id));

        doctorRepository.delete(doctor);
    }

    // Chuyển Entity thành Response DTO
    private DoctorResponse convertToResponse(Doctor doctor) {

        DoctorResponse response = new DoctorResponse();

        response.setId(doctor.getId());
        response.setUserId(doctor.getUserId());

        response.setSpecialtyId(doctor.getSpecialty().getId());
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
