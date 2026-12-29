import apiClient from './apiClient';

/**
 * Booking Orchestrator (Saga) API — đi qua API Gateway (/api/booking/**)
 * Đối chiếu với BookingOrchestratorController trong backend/booking-orchestrator:
 * - POST /api/booking/appointments (hỗ trợ header Idempotency-Key)
 * - GET  /api/booking/sagas
 * - GET  /api/booking/sagas/{sagaId}
 * - GET  /api/booking/sagas/code/{sagaCode}
 */
const bookingService = {
  bookAppointmentSaga: (payload, idempotencyKey) =>
    apiClient
      .post('/api/booking/appointments', payload, {
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      })
      .then((res) => res.data),

  getSagas: (params) =>
    apiClient.get('/api/booking/sagas', { params }).then((res) => res.data),

  getSagaById: (sagaId) =>
    apiClient.get(`/api/booking/sagas/${sagaId}`).then((res) => res.data),

  getSagaByCode: (sagaCode) =>
    apiClient.get(`/api/booking/sagas/code/${sagaCode}`).then((res) => res.data),
};

export default bookingService;
