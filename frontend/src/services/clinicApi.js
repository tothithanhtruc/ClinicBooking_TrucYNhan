import { DEFAULT_TIME_SLOTS, MOCK_DOCTORS, MOCK_SPECIALTIES } from '../data/mockData';

const CLINIC_API = '/api/clinic';
const BOOKING_API = '/api/booking';

async function fetchJson(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      let message = `HTTP ${res.status}`;
      try {
        const errBody = await res.json();
        message = errBody.message || errBody.error || message;
      } catch {
        // ignore JSON parse error
      }
      const err = new Error(message);
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

export async function getSpecialties() {
  try {
    const data = await fetchJson(`${CLINIC_API}/specialties?status=ACTIVE`);
    if (Array.isArray(data)) {
      return {
        data: data.length > 0 ? data : MOCK_SPECIALTIES,
        fromApi: true,
        isEmptyDb: data.length === 0,
      };
    }
  } catch {
    // Fallback to curated UI data when backend is offline
  }
  return { data: MOCK_SPECIALTIES, fromApi: false, isEmptyDb: false };
}

export async function getDoctors(specialtyId = null) {
  try {
    const params = new URLSearchParams({ status: 'ACTIVE' });
    if (specialtyId) params.set('specialtyId', String(specialtyId));
    const data = await fetchJson(`${CLINIC_API}/doctors?${params.toString()}`);
    if (Array.isArray(data)) {
      const filteredFallback = specialtyId
        ? MOCK_DOCTORS.filter((doc) => doc.specialtyId === Number(specialtyId))
        : MOCK_DOCTORS;
      return {
        data: data.length > 0 ? data : filteredFallback,
        fromApi: true,
        isEmptyDb: data.length === 0,
      };
    }
  } catch {
    // Fallback to curated UI data when backend is offline
  }
  const filtered = specialtyId
    ? MOCK_DOCTORS.filter((doc) => doc.specialtyId === Number(specialtyId))
    : MOCK_DOCTORS;
  return { data: filtered, fromApi: false, isEmptyDb: false };
}

function parseDefaultSlots() {
  return DEFAULT_TIME_SLOTS.map((label) => {
    const [start, end] = label.split(' - ');
    return {
      label,
      startTime: `${start}:00`,
      endTime: `${end}:00`,
      status: 'AVAILABLE',
    };
  });
}

export async function getDoctorSlots(doctorId, workDate) {
  try {
    const data = await fetchJson(
      `${CLINIC_API}/work-schedules/doctor/${doctorId}/slots?workDate=${workDate}`
    );
    if (Array.isArray(data) && data.length > 0) {
      return data
        .filter((s) => !s.status || s.status === 'AVAILABLE')
        .map((s) => {
          const start = String(s.startTime).slice(0, 5);
          const end = String(s.endTime).slice(0, 5);
          return {
            scheduleId: s.scheduleId,
            label: `${start} - ${end}`,
            startTime: String(s.startTime).length === 5 ? `${s.startTime}:00` : String(s.startTime),
            endTime: String(s.endTime).length === 5 ? `${s.endTime}:00` : String(s.endTime),
            status: s.status || 'AVAILABLE',
          };
        });
    }
  } catch {
    // Fallback to default slots when backend is offline
  }
  return parseDefaultSlots();
}

export async function findOrCreatePatient({ fullName, phone, email }) {
  const existing = await fetchJson(
    `${CLINIC_API}/patients?keyword=${encodeURIComponent(phone.trim())}`
  );
  if (Array.isArray(existing) && existing.length > 0) {
    return existing[0];
  }

  return await fetchJson(`${CLINIC_API}/patients`, {
    method: 'POST',
    body: JSON.stringify({
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email?.trim() || null,
      status: 'ACTIVE',
    }),
  });
}

export async function bookAppointment({
  doctorId,
  patientName,
  patientPhone,
  patientEmail,
  appointmentDate,
  startTime,
  endTime,
  reason,
  paymentMethod = 'CASH',
  paymentAmount = 150000,
}) {
  const idempotencyKey =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `cb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  try {
    const patient = await findOrCreatePatient({
      fullName: patientName,
      phone: patientPhone,
      email: patientEmail,
    });

    const sagaPayload = {
      patientId: patient.id,
      doctorId: Number(doctorId),
      appointmentDate,
      startTime,
      endTime,
      reason: reason?.trim() || 'Khám bệnh theo lịch hẹn',
      paymentMethod,
      paymentAmount: Number(paymentAmount) || 150000,
      paymentStatus: 'SUCCESS',
      transactionReference: `WEB-${Date.now()}`,
      idempotencyKey,
    };

    try {
      const bookingRes = await fetchJson(`${BOOKING_API}/appointments`, {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(sagaPayload),
      });
      return {
        success: true,
        fromApi: true,
        mode: 'saga',
        data: bookingRes,
      };
    } catch (sagaErr) {
      // If booking-orchestrator is down (502/503/404), try clinic-service directly
      if (!sagaErr.status || sagaErr.status >= 500 || sagaErr.status === 404) {
        const directRes = await fetchJson(`${CLINIC_API}/appointments`, {
          method: 'POST',
          body: JSON.stringify({
            patientId: patient.id,
            doctorId: Number(doctorId),
            appointmentDate,
            startTime,
            endTime,
            reason: reason?.trim() || 'Khám bệnh theo lịch hẹn',
          }),
        });
        return {
          success: true,
          fromApi: true,
          mode: 'clinic-direct',
          data: {
            appointmentId: directRes.id,
            appointment: directRes,
            sagaStatus: directRes.status || 'CONFIRMED',
          },
        };
      }
      throw sagaErr;
    }
  } catch (err) {
    // Only fall back to demo confirmation when backend gateway is unreachable
    if (!err.status || err.status >= 502) {
      const code = `CB-${Math.floor(100000 + Math.random() * 900000)}`;
      return {
        success: true,
        fromApi: false,
        mode: 'demo',
        data: {
          sagaCode: code,
          appointmentId: code,
          sagaStatus: 'CONFIRMED',
          appointmentDate,
          startTime,
          endTime,
        },
      };
    }
    return {
      success: false,
      fromApi: true,
      error: err.message || 'Đặt lịch thất bại. Vui lòng kiểm tra lại thông tin.',
    };
  }
}

export async function getAppointmentsByPatient(patientId) {
  return await fetchJson(`${CLINIC_API}/patients/${patientId}/appointments`);
}
