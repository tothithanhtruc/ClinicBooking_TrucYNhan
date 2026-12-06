
package com.example.clinic_service.service;

import com.example.clinic_service.entity.Specialty;
import com.example.clinic_service.repository.SpecialtyRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SpecialtyService {

    private final SpecialtyRepository specialtyRepository;

    public SpecialtyService(SpecialtyRepository specialtyRepository) {
        this.specialtyRepository = specialtyRepository;
    }

    // Lấy tất cả chuyên khoa
    public List<Specialty> getAllSpecialties() {
        return specialtyRepository.findAll();
    }

    // Lấy chuyên khoa theo ID
    public Specialty getSpecialtyById(Long id) {
        return specialtyRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Không tìm thấy chuyên khoa ID: " + id));
    }

    // Thêm chuyên khoa
    public Specialty createSpecialty(Specialty specialty) {

        if (specialtyRepository.existsByCode(specialty.getCode())) {
            throw new RuntimeException("Mã chuyên khoa đã tồn tại!");
        }

        return specialtyRepository.save(specialty);
    }

    // Cập nhật chuyên khoa
    public Specialty updateSpecialty(Long id, Specialty request) {

        Specialty specialty = getSpecialtyById(id);

        if (!specialty.getCode().equals(request.getCode())
                && specialtyRepository.existsByCode(request.getCode())) {
            throw new RuntimeException("Mã chuyên khoa đã tồn tại!");
        }

        specialty.setCode(request.getCode());
        specialty.setName(request.getName());
        specialty.setDescription(request.getDescription());
        specialty.setIconUrl(request.getIconUrl());
        specialty.setStatus(request.getStatus());

        return specialtyRepository.save(specialty);
    }

    // Xóa chuyên khoa
    public void deleteSpecialty(Long id) {
        Specialty specialty = getSpecialtyById(id);
        specialtyRepository.delete(specialty);
    }
}
