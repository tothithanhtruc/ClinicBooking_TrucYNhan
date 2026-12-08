package com.example.clinic_service.service;

import com.example.clinic_service.dto.TimeSlotResponse;
import com.example.clinic_service.dto.WorkScheduleRequest;
import com.example.clinic_service.dto.WorkScheduleResponse;
import com.example.clinic_service.entity.Doctor;
import com.example.clinic_service.entity.WorkSchedule;
import com.example.clinic_service.exception.BadRequestException;
import com.example.clinic_service.exception.ConflictException;
import com.example.clinic_service.exception.ResourceNotFoundException;
import com.example.clinic_service.repository.DoctorRepository;
import com.example.clinic_service.repository.WorkScheduleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class WorkScheduleService {

    private static final String STATUS_AVAILABLE = "AVAILABLE";
    private static final String STATUS_CANCELLED = "CANCELLED";

    private final WorkScheduleRepository workScheduleRepository;
    private final DoctorRepository doctorRepository;

    public WorkScheduleService(
            WorkScheduleRepository workScheduleRepository,
            DoctorRepository doctorRepository) {
        this.workScheduleRepository = workScheduleRepository;
        this.doctorRepository = doctorRepository;
    }

    /** Lấy danh sách lịch làm việc với bộ lọc tùy chọn. */
    @Transactional(readOnly = true)
    public List<WorkScheduleResponse> getWorkSchedules(
            Long doctorId,
            Long specialtyId,
            LocalDate workDate,
            LocalDate fromDate,
            LocalDate toDate,
            String status) {
        validateDateRange(fromDate, toDate);

        List<WorkSchedule> baseList;
        if (doctorId != null && workDate != null) {
            baseList = workScheduleRepository.findByDoctorIdAndWorkDateOrderByStartTimeAsc(doctorId, workDate);
        } else if (doctorId != null && fromDate != null && toDate != null) {
            baseList = workScheduleRepository.findByDoctorIdAndWorkDateBetweenOrderByWorkDateAscStartTimeAsc(
                    doctorId, fromDate, toDate);
        } else if (doctorId != null) {
            baseList = workScheduleRepository.findByDoctorIdOrderByWorkDateAscStartTimeAsc(doctorId);
        } else if (specialtyId != null) {
            baseList = workScheduleRepository.findByDoctorSpecialtyIdOrderByWorkDateAscStartTimeAsc(specialtyId);
        } else if (workDate != null) {
            baseList = workScheduleRepository.findByWorkDateOrderByStartTimeAsc(workDate);
        } else {
            baseList = workScheduleRepository.findAll();
        }

        return filterSchedules(baseList, doctorId, specialtyId, workDate, fromDate, toDate, status)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy lịch làm việc theo ID. */
    @Transactional(readOnly = true)
    public WorkScheduleResponse getWorkScheduleById(Long id) {
        WorkSchedule schedule = findScheduleOrThrow(id);
        return convertToResponse(schedule);
    }

    /** Lấy lịch làm việc của một bác sĩ (kiểm tra bác sĩ tồn tại). */
    @Transactional(readOnly = true)
    public List<WorkScheduleResponse> getWorkSchedulesByDoctor(
            Long doctorId,
            LocalDate workDate,
            LocalDate fromDate,
            LocalDate toDate,
            String status) {
        if (!doctorRepository.existsById(doctorId)) {
            throw new ResourceNotFoundException("Không tìm thấy bác sĩ ID: " + doctorId);
        }
        return getWorkSchedules(doctorId, null, workDate, fromDate, toDate, status);
    }

    /** Lấy các khung giờ (slot) được chia từ một lịch làm việc. */
    @Transactional(readOnly = true)
    public List<TimeSlotResponse> getScheduleSlots(Long scheduleId) {
        WorkSchedule schedule = findScheduleOrThrow(scheduleId);
        return buildSlots(schedule);
    }

    /** Lấy các khung giờ còn hiệu lực (AVAILABLE) của một bác sĩ trong ngày. */
    @Transactional(readOnly = true)
    public List<TimeSlotResponse> getDoctorAvailableSlots(Long doctorId, LocalDate workDate) {
        if (!doctorRepository.existsById(doctorId)) {
            throw new ResourceNotFoundException("Không tìm thấy bác sĩ ID: " + doctorId);
        }
        List<WorkSchedule> schedules = workScheduleRepository
                .findByDoctorIdAndWorkDateOrderByStartTimeAsc(doctorId, workDate);

        List<TimeSlotResponse> slots = new ArrayList<>();
        for (WorkSchedule schedule : schedules) {
            if (STATUS_AVAILABLE.equalsIgnoreCase(schedule.getStatus())) {
                slots.addAll(buildSlots(schedule));
            }
        }
        return slots;
    }

    /** Tạo mới lịch làm việc cho bác sĩ. */
    public WorkScheduleResponse createWorkSchedule(WorkScheduleRequest request) {
        Doctor doctor = findDoctorOrThrow(request.getDoctorId());
        if ("INACTIVE".equalsIgnoreCase(doctor.getStatus())) {
            throw new BadRequestException("Không thể tạo lịch làm việc cho bác sĩ đang tạm ngưng hoạt động");
        }

        int slotDuration = resolveSlotDuration(request.getSlotDurationMinutes(), 30);
        int maxBookings = resolveMaxBookings(request.getMaxBookings(), 1);
        String status = resolveStatus(request.getStatus(), STATUS_AVAILABLE);

        validateScheduleTimes(request.getStartTime(), request.getEndTime(), slotDuration);
        checkOverlapIfActive(doctor.getId(), request.getWorkDate(), request.getStartTime(), request.getEndTime(), status, null);

        WorkSchedule schedule = new WorkSchedule();
        applyRequest(schedule, doctor, request, slotDuration, maxBookings, status);

        WorkSchedule saved = workScheduleRepository.save(schedule);
        return convertToResponse(saved);
    }

    /** Cập nhật lịch làm việc. */
    public WorkScheduleResponse updateWorkSchedule(Long id, WorkScheduleRequest request) {
        WorkSchedule schedule = findScheduleOrThrow(id);
        Doctor doctor = findDoctorOrThrow(request.getDoctorId());
        if ("INACTIVE".equalsIgnoreCase(doctor.getStatus())) {
            throw new BadRequestException("Không thể gán lịch làm việc cho bác sĩ đang tạm ngưng hoạt động");
        }

        int fallbackDuration = schedule.getSlotDurationMinutes() != null ? schedule.getSlotDurationMinutes() : 30;
        int fallbackMaxBookings = schedule.getMaxBookings() != null ? schedule.getMaxBookings() : 1;
        String fallbackStatus = StringUtils.hasText(schedule.getStatus()) ? schedule.getStatus() : STATUS_AVAILABLE;

        int slotDuration = resolveSlotDuration(request.getSlotDurationMinutes(), fallbackDuration);
        int maxBookings = resolveMaxBookings(request.getMaxBookings(), fallbackMaxBookings);
        String status = resolveStatus(request.getStatus(), fallbackStatus);

        validateScheduleTimes(request.getStartTime(), request.getEndTime(), slotDuration);
        checkOverlapIfActive(doctor.getId(), request.getWorkDate(), request.getStartTime(), request.getEndTime(), status, id);

        applyRequest(schedule, doctor, request, slotDuration, maxBookings, status);

        WorkSchedule updated = workScheduleRepository.save(schedule);
        return convertToResponse(updated);
    }

    /** Cập nhật nhanh trạng thái lịch làm việc. */
    public WorkScheduleResponse updateWorkScheduleStatus(Long id, String status) {
        if (!StringUtils.hasText(status)) {
            throw new BadRequestException("Trạng thái không được để trống");
        }
        String normalizedStatus = status.trim().toUpperCase();
        if (normalizedStatus.length() > 20) {
            throw new BadRequestException("Trạng thái tối đa 20 ký tự");
        }

        WorkSchedule schedule = findScheduleOrThrow(id);
        checkOverlapIfActive(
                schedule.getDoctor().getId(),
                schedule.getWorkDate(),
                schedule.getStartTime(),
                schedule.getEndTime(),
                normalizedStatus,
                id
        );

        schedule.setStatus(normalizedStatus);
        WorkSchedule updated = workScheduleRepository.save(schedule);
        return convertToResponse(updated);
    }

    /** Xóa lịch làm việc. */
    public void deleteWorkSchedule(Long id) {
        WorkSchedule schedule = findScheduleOrThrow(id);
        workScheduleRepository.delete(schedule);
    }

    private WorkSchedule findScheduleOrThrow(Long id) {
        return workScheduleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lịch làm việc ID: " + id));
    }

    private Doctor findDoctorOrThrow(Long doctorId) {
        return doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bác sĩ ID: " + doctorId));
    }

    private void validateDateRange(LocalDate fromDate, LocalDate toDate) {
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new BadRequestException("Ngày bắt đầu (fromDate) không được sau ngày kết thúc (toDate)");
        }
    }

    private void validateScheduleTimes(LocalTime startTime, LocalTime endTime, int slotDurationMinutes) {
        if (!endTime.isAfter(startTime)) {
            throw new BadRequestException("Giờ kết thúc phải sau giờ bắt đầu");
        }
        long totalMinutes = Duration.between(startTime, endTime).toMinutes();
        if (slotDurationMinutes > totalMinutes) {
            throw new BadRequestException("Thời lượng slot (" + slotDurationMinutes + " phút) không được lớn hơn tổng thời gian ca làm việc (" + totalMinutes + " phút)");
        }
    }

    private void checkOverlapIfActive(
            Long doctorId,
            LocalDate workDate,
            LocalTime startTime,
            LocalTime endTime,
            String status,
            Long excludeId) {
        if (STATUS_CANCELLED.equalsIgnoreCase(status)) {
            return;
        }
        boolean overlaps = workScheduleRepository.existsOverlappingSchedule(
                doctorId, workDate, startTime, endTime, excludeId);
        if (overlaps) {
            throw new ConflictException("Bác sĩ đã có lịch làm việc trùng thời gian trong ngày " + workDate);
        }
    }

    private int resolveSlotDuration(Integer requested, int fallback) {
        int value = requested != null ? requested : fallback;
        if (value < 5 || value > 480) {
            throw new BadRequestException("Thời lượng mỗi slot phải từ 5 đến 480 phút");
        }
        return value;
    }

    private int resolveMaxBookings(Integer requested, int fallback) {
        int value = requested != null ? requested : fallback;
        if (value < 1) {
            throw new BadRequestException("Số lượt đặt tối đa phải ít nhất là 1");
        }
        return value;
    }

    private String resolveStatus(String requested, String fallback) {
        return StringUtils.hasText(requested) ? requested.trim().toUpperCase() : fallback;
    }

    private List<WorkSchedule> filterSchedules(
            List<WorkSchedule> schedules,
            Long doctorId,
            Long specialtyId,
            LocalDate workDate,
            LocalDate fromDate,
            LocalDate toDate,
            String status) {
        return schedules.stream()
                .filter(ws -> doctorId == null || ws.getDoctor().getId().equals(doctorId))
                .filter(ws -> specialtyId == null || ws.getDoctor().getSpecialty().getId().equals(specialtyId))
                .filter(ws -> workDate == null || ws.getWorkDate().equals(workDate))
                .filter(ws -> fromDate == null || !ws.getWorkDate().isBefore(fromDate))
                .filter(ws -> toDate == null || !ws.getWorkDate().isAfter(toDate))
                .filter(ws -> !StringUtils.hasText(status) || ws.getStatus().equalsIgnoreCase(status.trim()))
                .toList();
    }

    private List<TimeSlotResponse> buildSlots(WorkSchedule schedule) {
        List<TimeSlotResponse> slots = new ArrayList<>();
        int duration = schedule.getSlotDurationMinutes();
        LocalTime cursor = schedule.getStartTime();
        LocalTime endTime = schedule.getEndTime();

        // So sánh theo Duration để tránh lỗi tràn qua nửa đêm của LocalTime.plusMinutes
        while (Duration.between(cursor, endTime).toMinutes() >= duration) {
            LocalTime slotEnd = cursor.plusMinutes(duration);
            slots.add(new TimeSlotResponse(
                    schedule.getId(),
                    schedule.getDoctor().getId(),
                    schedule.getDoctor().getFullName(),
                    schedule.getWorkDate(),
                    cursor,
                    slotEnd,
                    schedule.getMaxBookings(),
                    schedule.getStatus()
            ));
            cursor = slotEnd;
        }
        return slots;
    }

    private void applyRequest(
            WorkSchedule schedule,
            Doctor doctor,
            WorkScheduleRequest request,
            int slotDuration,
            int maxBookings,
            String status) {
        schedule.setDoctor(doctor);
        schedule.setWorkDate(request.getWorkDate());
        schedule.setStartTime(request.getStartTime());
        schedule.setEndTime(request.getEndTime());
        schedule.setSlotDurationMinutes(slotDuration);
        schedule.setMaxBookings(maxBookings);
        schedule.setStatus(status);
    }

    private WorkScheduleResponse convertToResponse(WorkSchedule schedule) {
        WorkScheduleResponse response = new WorkScheduleResponse();
        response.setId(schedule.getId());
        response.setDoctorId(schedule.getDoctor().getId());
        response.setDoctorName(schedule.getDoctor().getFullName());
        response.setSpecialtyId(schedule.getDoctor().getSpecialty().getId());
        response.setSpecialtyName(schedule.getDoctor().getSpecialty().getName());
        response.setWorkDate(schedule.getWorkDate());
        response.setStartTime(schedule.getStartTime());
        response.setEndTime(schedule.getEndTime());
        response.setSlotDurationMinutes(schedule.getSlotDurationMinutes());
        response.setMaxBookings(schedule.getMaxBookings());
        response.setStatus(schedule.getStatus());
        response.setCreatedAt(schedule.getCreatedAt());
        response.setUpdatedAt(schedule.getUpdatedAt());
        return response;
    }
}
