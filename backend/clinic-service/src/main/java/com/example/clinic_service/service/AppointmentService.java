package com.example.clinic_service.service;

import com.example.clinic_service.dto.AppointmentRequest;
import com.example.clinic_service.dto.AppointmentResponse;
import com.example.clinic_service.entity.Appointment;
import com.example.clinic_service.entity.AppointmentStatus;
import com.example.clinic_service.entity.Doctor;
import com.example.clinic_service.entity.Patient;
import com.example.clinic_service.entity.WorkSchedule;
import com.example.clinic_service.exception.BadRequestException;
import com.example.clinic_service.exception.ConflictException;
import com.example.clinic_service.exception.ResourceNotFoundException;
import com.example.clinic_service.repository.AppointmentRepository;
import com.example.clinic_service.repository.DoctorRepository;
import com.example.clinic_service.repository.PatientRepository;
import com.example.clinic_service.repository.WorkScheduleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Service
@Transactional
public class AppointmentService {

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String SCHEDULE_AVAILABLE = "AVAILABLE";

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final WorkScheduleRepository workScheduleRepository;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            WorkScheduleRepository workScheduleRepository) {
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.workScheduleRepository = workScheduleRepository;
    }

    /** Lấy danh sách lịch khám với bộ lọc tùy chọn. */
    @Transactional(readOnly = true)
    public List<AppointmentResponse> getAppointments(
            Long patientId,
            Long doctorId,
            LocalDate appointmentDate,
            AppointmentStatus status) {
        List<Appointment> baseList;
        if (doctorId != null && appointmentDate != null) {
            baseList = appointmentRepository.findByDoctorIdAndAppointmentDateOrderByStartTimeAsc(doctorId, appointmentDate);
        } else if (doctorId != null) {
            baseList = appointmentRepository.findByDoctorIdOrderByAppointmentDateDescStartTimeAsc(doctorId);
        } else if (patientId != null) {
            baseList = appointmentRepository.findByPatientIdOrderByAppointmentDateDescStartTimeAsc(patientId);
        } else if (appointmentDate != null) {
            baseList = appointmentRepository.findByAppointmentDateOrderByStartTimeAsc(appointmentDate);
        } else if (status != null) {
            baseList = appointmentRepository.findByStatusOrderByAppointmentDateDescStartTimeAsc(status);
        } else {
            baseList = appointmentRepository.findAll();
        }

        return baseList.stream()
                .filter(a -> patientId == null || a.getPatient().getId().equals(patientId))
                .filter(a -> doctorId == null || a.getDoctor().getId().equals(doctorId))
                .filter(a -> appointmentDate == null || a.getAppointmentDate().equals(appointmentDate))
                .filter(a -> status == null || a.getStatus() == status)
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy chi tiết lịch khám theo ID. */
    @Transactional(readOnly = true)
    public AppointmentResponse getAppointmentById(Long id) {
        return convertToResponse(findAppointmentOrThrow(id));
    }

    /** Lấy danh sách lịch khám của một bệnh nhân. */
    @Transactional(readOnly = true)
    public List<AppointmentResponse> getAppointmentsByPatient(Long patientId) {
        if (!patientRepository.existsById(patientId)) {
            throw new ResourceNotFoundException("Không tìm thấy bệnh nhân ID: " + patientId);
        }
        return appointmentRepository.findByPatientIdOrderByAppointmentDateDescStartTimeAsc(patientId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Lấy danh sách lịch khám của một bác sĩ. */
    @Transactional(readOnly = true)
    public List<AppointmentResponse> getAppointmentsByDoctor(Long doctorId, LocalDate appointmentDate) {
        if (!doctorRepository.existsById(doctorId)) {
            throw new ResourceNotFoundException("Không tìm thấy bác sĩ ID: " + doctorId);
        }
        List<Appointment> appointments = appointmentDate != null
                ? appointmentRepository.findByDoctorIdAndAppointmentDateOrderByStartTimeAsc(doctorId, appointmentDate)
                : appointmentRepository.findByDoctorIdOrderByAppointmentDateDescStartTimeAsc(doctorId);
        return appointments.stream()
                .map(this::convertToResponse)
                .toList();
    }

    /** Đặt lịch khám mới với kiểm tra lịch làm việc, chống trùng khoảng giờ và khóa đồng thời. */
    public AppointmentResponse createAppointment(AppointmentRequest request) {
        validateTimeOrderAndNotPast(request.getAppointmentDate(), request.getStartTime(), request.getEndTime());

        Patient patient = patientRepository.findById(request.getPatientId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bệnh nhân ID: " + request.getPatientId()));
        if (!STATUS_ACTIVE.equalsIgnoreCase(patient.getStatus())) {
            throw new BadRequestException("Bệnh nhân đang ngừng hoạt động, không thể đặt lịch");
        }

        // Khóa bi quan trên bản ghi bác sĩ để tuần tự hóa các yêu cầu đặt lịch đồng thời cho cùng bác sĩ
        Doctor doctor = doctorRepository.findByIdForUpdate(request.getDoctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bác sĩ ID: " + request.getDoctorId()));
        if (!STATUS_ACTIVE.equalsIgnoreCase(doctor.getStatus())) {
            throw new BadRequestException("Bác sĩ đang tạm ngưng hoạt động, không thể đặt lịch");
        }

        WorkSchedule matchingSchedule = findMatchingWorkSchedule(
                doctor.getId(),
                request.getAppointmentDate(),
                request.getStartTime(),
                request.getEndTime()
        );

        long doctorOverlaps = appointmentRepository.countOverlappingDoctorAppointments(
                doctor.getId(),
                request.getAppointmentDate(),
                request.getStartTime(),
                request.getEndTime(),
                null
        );
        int maxBookings = matchingSchedule.getMaxBookings() != null ? matchingSchedule.getMaxBookings() : 1;
        if (doctorOverlaps >= maxBookings) {
            throw new ConflictException("Khung giờ " + request.getStartTime() + " - " + request.getEndTime()
                    + " ngày " + request.getAppointmentDate() + " của bác sĩ đã có lịch đặt trùng");
        }

        long patientOverlaps = appointmentRepository.countOverlappingPatientAppointments(
                patient.getId(),
                request.getAppointmentDate(),
                request.getStartTime(),
                request.getEndTime(),
                null
        );
        if (patientOverlaps > 0) {
            throw new ConflictException("Bệnh nhân đã có lịch khám khác trùng khung giờ "
                    + request.getStartTime() + " - " + request.getEndTime() + " ngày " + request.getAppointmentDate());
        }

        Appointment appointment = new Appointment();
        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setAppointmentDate(request.getAppointmentDate());
        appointment.setStartTime(request.getStartTime());
        appointment.setEndTime(request.getEndTime());
        appointment.setReason(StringUtils.hasText(request.getReason()) ? request.getReason().trim() : null);
        appointment.setStatus(AppointmentStatus.PENDING);

        Appointment saved = appointmentRepository.save(appointment);
        return convertToResponse(saved);
    }

    /** Xác nhận lịch khám (PENDING -> CONFIRMED). */
    public AppointmentResponse confirmAppointment(Long id) {
        Appointment appointment = findAppointmentOrThrow(id);
        if (appointment.getStatus() != AppointmentStatus.PENDING) {
            throw new BadRequestException("Chỉ có thể xác nhận lịch khám đang ở trạng thái PENDING (hiện tại: "
                    + appointment.getStatus() + ")");
        }
        appointment.setStatus(AppointmentStatus.CONFIRMED);
        return convertToResponse(appointmentRepository.save(appointment));
    }

    /** Hủy lịch khám (PENDING/CONFIRMED -> CANCELLED). */
    public AppointmentResponse cancelAppointment(Long id) {
        Appointment appointment = findAppointmentOrThrow(id);
        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            throw new BadRequestException("Lịch khám đã được hủy trước đó");
        }
        if (appointment.getStatus() == AppointmentStatus.COMPLETED) {
            throw new BadRequestException("Không thể hủy lịch khám đã hoàn thành");
        }
        appointment.setStatus(AppointmentStatus.CANCELLED);
        return convertToResponse(appointmentRepository.save(appointment));
    }

    /** Cập nhật trạng thái lịch khám (hỗ trợ hoàn thành hoặc đổi trạng thái hợp lệ). */
    public AppointmentResponse updateAppointmentStatus(Long id, AppointmentStatus newStatus) {
        if (newStatus == null) {
            throw new BadRequestException("Trạng thái lịch khám không được để trống");
        }
        Appointment appointment = findAppointmentOrThrow(id);
        AppointmentStatus current = appointment.getStatus();

        if (current == AppointmentStatus.CANCELLED || current == AppointmentStatus.COMPLETED) {
            throw new BadRequestException("Không thể thay đổi trạng thái của lịch khám đã " + current);
        }
        if (newStatus == AppointmentStatus.PENDING) {
            throw new BadRequestException("Không thể chuyển ngược lịch khám về trạng thái PENDING");
        }

        appointment.setStatus(newStatus);
        return convertToResponse(appointmentRepository.save(appointment));
    }

    private Appointment findAppointmentOrThrow(Long id) {
        return appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lịch khám ID: " + id));
    }

    private void validateTimeOrderAndNotPast(LocalDate date, LocalTime startTime, LocalTime endTime) {
        if (!endTime.isAfter(startTime)) {
            throw new BadRequestException("Giờ kết thúc phải sau giờ bắt đầu");
        }
        LocalDate today = LocalDate.now();
        if (date.isBefore(today)) {
            throw new BadRequestException("Không thể đặt lịch khám trong quá khứ");
        }
        if (date.equals(today) && !startTime.isAfter(LocalTime.now())) {
            throw new BadRequestException("Không thể đặt lịch khám với giờ bắt đầu đã qua");
        }
    }

    private WorkSchedule findMatchingWorkSchedule(
            Long doctorId,
            LocalDate appointmentDate,
            LocalTime startTime,
            LocalTime endTime) {
        List<WorkSchedule> schedules = workScheduleRepository
                .findByDoctorIdAndWorkDateOrderByStartTimeAsc(doctorId, appointmentDate);

        if (schedules.isEmpty()) {
            throw new BadRequestException("Bác sĩ chưa có lịch làm việc trong ngày " + appointmentDate);
        }

        return schedules.stream()
                .filter(ws -> SCHEDULE_AVAILABLE.equalsIgnoreCase(ws.getStatus()))
                .filter(ws -> !startTime.isBefore(ws.getStartTime()) && !endTime.isAfter(ws.getEndTime()))
                .findFirst()
                .orElseThrow(() -> new BadRequestException(
                        "Khung giờ " + startTime + " - " + endTime + " không nằm trong ca làm việc khả dụng của bác sĩ"));
    }

    private AppointmentResponse convertToResponse(Appointment appointment) {
        AppointmentResponse response = new AppointmentResponse();
        response.setId(appointment.getId());
        response.setPatientId(appointment.getPatient().getId());
        response.setPatientName(appointment.getPatient().getFullName());
        response.setPatientPhone(appointment.getPatient().getPhone());
        response.setDoctorId(appointment.getDoctor().getId());
        response.setDoctorName(appointment.getDoctor().getFullName());
        response.setSpecialtyId(appointment.getDoctor().getSpecialty().getId());
        response.setSpecialtyName(appointment.getDoctor().getSpecialty().getName());
        response.setConsultationFee(appointment.getDoctor().getConsultationFee());
        response.setAppointmentDate(appointment.getAppointmentDate());
        response.setStartTime(appointment.getStartTime());
        response.setEndTime(appointment.getEndTime());
        response.setReason(appointment.getReason());
        response.setStatus(appointment.getStatus());
        response.setCreatedAt(appointment.getCreatedAt());
        response.setUpdatedAt(appointment.getUpdatedAt());
        return response;
    }
}
