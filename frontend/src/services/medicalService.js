import apiClient from './apiClient';

/**
 * Medical Service API — đi qua API Gateway (/api/medical/**)
 * Đối chiếu với các Controller trong backend/medical-service:
 * - MedicalRecordController (/api/medical/records)
 * - DiagnosisController (/api/medical/records/{recordId}/diagnoses)
 * - PrescriptionController (/api/medical/prescriptions, /api/medical/records/{recordId}/prescriptions)
 */
const medicalService = {
  // ===== MEDICAL RECORDS =====
  getRecords: () =>
    apiClient.get('/api/medical/records').then((res) => res.data),

  getRecordById: (id) =>
    apiClient.get(`/api/medical/records/${id}`).then((res) => res.data),

  getRecordsByPatient: (patientId) =>
    apiClient.get(`/api/medical/records/patient/${patientId}`).then((res) => res.data),

  createRecord: (payload) =>
    apiClient.post('/api/medical/records', payload).then((res) => res.data),

  updateRecord: (id, payload) =>
    apiClient.put(`/api/medical/records/${id}`, payload).then((res) => res.data),

  deleteRecord: (id) =>
    apiClient.delete(`/api/medical/records/${id}`).then((res) => res.data),

  // ===== DIAGNOSES =====
  getDiagnosesByRecord: (recordId) =>
    apiClient
      .get(`/api/medical/records/${recordId}/diagnoses`)
      .then((res) => res.data),

  createDiagnosis: (recordId, payload) =>
    apiClient
      .post(`/api/medical/records/${recordId}/diagnoses`, payload)
      .then((res) => res.data),

  // ===== PRESCRIPTIONS =====
  createPrescription: (payload) =>
    apiClient.post('/api/medical/prescriptions', payload).then((res) => res.data),

  getPrescriptionsByRecord: (recordId) =>
    apiClient
      .get(`/api/medical/records/${recordId}/prescriptions`)
      .then((res) => res.data),

  getPrescriptionById: (id) =>
    apiClient.get(`/api/medical/prescriptions/${id}`).then((res) => res.data),

  // Dùng PUT để tương thích với API Gateway predicates (GET,POST,PUT,DELETE)
  updatePrescriptionStatus: (id, status) =>
    apiClient
      .put(`/api/medical/prescriptions/${id}/status`, { status })
      .then((res) => res.data),

  // Kiểm tra sức khỏe Medical Service
  testService: () =>
    apiClient.get('/api/medical/test').then((res) => res.data),
};

export default medicalService;
