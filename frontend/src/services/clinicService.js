import apiClient from './apiClient';

/**
 * Clinic Service API — đi qua API Gateway (/api/clinic/**)
 * Đối chiếu trực tiếp với các Controller trong backend/clinic-service:
 * - SpecialtyController (/api/clinic/specialties)
 * - DoctorController (/api/clinic/doctors)
 * - PatientController (/api/clinic/patients)
 * - WorkScheduleController (/api/clinic/work-schedules)
 * - AppointmentController (/api/clinic/appointments)
 */
const clinicService = {
  // ===== SPECIALTIES =====
  getSpecialties: (params) =>
    apiClient.get('/api/clinic/specialties', { params }).then((res) => res.data),

  getSpecialtyById: (id) =>
    apiClient.get(`/api/clinic/specialties/${id}`).then((res) => res.data),

  getSpecialtyByCode: (code) =>
    apiClient.get(`/api/clinic/specialties/code/${code}`).then((res) => res.data),

  createSpecialty: (payload) =>
    apiClient.post('/api/clinic/specialties', payload).then((res) => res.data),

  updateSpecialty: (id, payload) =>
    apiClient.put(`/api/clinic/specialties/${id}`, payload).then((res) => res.data),

  deleteSpecialty: (id) =>
    apiClient.delete(`/api/clinic/specialties/${id}`).then((res) => res.data),

  // ===== DOCTORS =====
  getDoctors: (params) =>
    apiClient.get('/api/clinic/doctors', { params }).then((res) => res.data),

  getDoctorsBySpecialty: (specialtyId, params) =>
    apiClient
      .get(`/api/clinic/doctors/specialty/${specialtyId}`, { params })
      .then((res) => res.data),

  getDoctorById: (id) =>
    apiClient.get(`/api/clinic/doctors/${id}`).then((res) => res.data),

  getDoctorByUserId: (userId) =>
    apiClient.get(`/api/clinic/doctors/user/${userId}`).then((res) => res.data),

  createDoctor: (payload) =>
    apiClient.post('/api/clinic/doctors', payload).then((res) => res.data),

  updateDoctor: (id, payload) =>
    apiClient.put(`/api/clinic/doctors/${id}`, payload).then((res) => res.data),

  deleteDoctor: (id) =>
    apiClient.delete(`/api/clinic/doctors/${id}`).then((res) => res.data),

  // ===== PATIENTS =====
  getPatients: (params) =>
    apiClient.get('/api/clinic/patients', { params }).then((res) => res.data),

  getPatientById: (id) =>
    apiClient.get(`/api/clinic/patients/${id}`).then((res) => res.data),

  createPatient: (payload) =>
    apiClient.post('/api/clinic/patients', payload).then((res) => res.data),

  updatePatient: (id, payload) =>
    apiClient.put(`/api/clinic/patients/${id}`, payload).then((res) => res.data),

  deactivatePatient: (id) =>
    apiClient.delete(`/api/clinic/patients/${id}`).then((res) => res.data),

  // ===== WORK SCHEDULES & SLOTS =====
  getWorkSchedules: (params) =>
    apiClient.get('/api/clinic/work-schedules', { params }).then((res) => res.data),

  getWorkScheduleById: (id) =>
    apiClient.get(`/api/clinic/work-schedules/${id}`).then((res) => res.data),

  getWorkSchedulesByDoctor: (doctorId, params) =>
    apiClient
      .get(`/api/clinic/work-schedules/doctor/${doctorId}`, { params })
      .then((res) => res.data),

  getAvailableSchedulesByDoctor: (doctorId, params) =>
    apiClient
      .get(`/api/clinic/work-schedules/doctor/${doctorId}/available`, { params })
      .then((res) => res.data),

  getScheduleSlots: (scheduleId) =>
    apiClient.get(`/api/clinic/work-schedules/${scheduleId}/slots`).then((res) => res.data),

  getDoctorAvailableSlots: (doctorId, workDate) =>
    apiClient
      .get(`/api/clinic/work-schedules/doctor/${doctorId}/slots`, {
        params: { workDate },
      })
      .then((res) => res.data),

  createWorkSchedule: (payload) =>
    apiClient.post('/api/clinic/work-schedules', payload).then((res) => res.data),

  updateWorkSchedule: (id, payload) =>
    apiClient.put(`/api/clinic/work-schedules/${id}`, payload).then((res) => res.data),

  // Lưu ý: Endpoint dùng PATCH; cần API Gateway cho phép Method PATCH nếu gọi qua Gateway
  updateWorkScheduleStatus: (id, status) =>
    apiClient
      .patch(`/api/clinic/work-schedules/${id}/status`, null, { params: { status } })
      .then((res) => res.data),

  deleteWorkSchedule: (id) =>
    apiClient.delete(`/api/clinic/work-schedules/${id}`).then((res) => res.data),

  // ===== APPOINTMENTS =====
  getAppointments: (params) =>
    apiClient.get('/api/clinic/appointments', { params }).then((res) => res.data),

  getAppointmentById: (id) =>
    apiClient.get(`/api/clinic/appointments/${id}`).then((res) => res.data),

  getAppointmentsByPatient: (patientId) =>
    apiClient
      .get(`/api/clinic/patients/${patientId}/appointments`)
      .then((res) => res.data),

  getAppointmentsByDoctor: (doctorId, date) =>
    apiClient
      .get(`/api/clinic/doctors/${doctorId}/appointments`, {
        params: date ? { date } : undefined,
      })
      .then((res) => res.data),

  createAppointment: (payload) =>
    apiClient.post('/api/clinic/appointments', payload).then((res) => res.data),

  confirmAppointment: (id) =>
    apiClient.put(`/api/clinic/appointments/${id}/confirm`).then((res) => res.data),

  cancelAppointment: (id) =>
    apiClient.put(`/api/clinic/appointments/${id}/cancel`).then((res) => res.data),

  // Lưu ý: Endpoint dùng PATCH; cần API Gateway cho phép Method PATCH nếu gọi qua Gateway
  updateAppointmentStatus: (id, status) =>
    apiClient
      .patch(`/api/clinic/appointments/${id}/status`, { status })
      .then((res) => res.data),
};

export default clinicService;
