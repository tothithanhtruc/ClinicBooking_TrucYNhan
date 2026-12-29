import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  FiActivity,
  FiAlertTriangle,
  FiCheckCircle,
  FiEye,
  FiPlay,
  FiRefreshCw,
  FiSearch,
  FiShield,
} from 'react-icons/fi';
import bookingService from '../../../services/bookingService';
import clinicService from '../../../services/clinicService';
import StatCard from '../../../components/shared/StatCard';
import StatusBadge from '../../../components/shared/StatusBadge';
import PaginationBar from '../../../components/shared/PaginationBar';
import AdminModal from '../../../components/shared/AdminModal';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorState from '../../../components/common/ErrorState';
import { PAYMENT_METHODS, SAGA_STATUS } from '../../../utils/constants';
import { formatDateTime } from '../../../utils/formatters';
import { showErrorAlert, showSuccessAlert } from '../../../utils/alerts';

const SAGA_STEPS = [
  'STARTED',
  'VALIDATING',
  'CREATING_APPOINTMENT',
  'CREATING_INVOICE',
  'PROCESSING_PAYMENT',
  'CONFIRMING_APPOINTMENT',
  'COMPLETED',
];

const EMPTY_BOOKING_FORM = {
  patientId: '',
  doctorId: '',
  appointmentDate: '',
  startTime: '08:00',
  endTime: '08:30',
  reason: '',
  discountAmount: 0,
  paymentMethod: 'BANK_TRANSFER',
  paymentAmount: '',
  paymentStatus: 'SUCCESS',
  transactionReference: '',
  idempotencyKey: '',
};

export default function SagaMonitoring() {
  const outletContext = useOutletContext() || {};
  const globalSearch = outletContext.globalSearch || '';

  const [sagas, setSagas] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [detailSaga, setDetailSaga] = useState(null);

  // Trigger Booking Saga Modal
  const [triggerOpen, setTriggerOpen] = useState(false);
  const [bookingForm, setBookingForm] = useState(EMPTY_BOOKING_FORM);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sagaRes, patRes, docRes] = await Promise.allSettled([
        bookingService.getSagas(),
        clinicService.getPatients(),
        clinicService.getDoctors(),
      ]);

      setPatients(patRes.status === 'fulfilled' && Array.isArray(patRes.value) ? patRes.value : []);
      setDoctors(docRes.status === 'fulfilled' && Array.isArray(docRes.value) ? docRes.value : []);

      if (sagaRes.status === 'rejected') {
        throw sagaRes.reason;
      }
      setSagas(Array.isArray(sagaRes.value) ? sagaRes.value : []);
    } catch (err) {
      setError(
        err?.message ||
          'Không thể kết nối đến Booking Orchestrator (/api/booking/sagas). Hãy kiểm tra service đã khởi chạy và đăng ký Eureka chưa.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchData]);

  const patientMap = useMemo(() => {
    const map = {};
    patients.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [patients]);

  const doctorMap = useMemo(() => {
    const map = {};
    doctors.forEach((d) => {
      map[d.id] = d;
    });
    return map;
  }, [doctors]);

  const effectiveSearch = (keyword || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return sagas.filter((s) => {
      const matchStatus = statusFilter === 'ALL' || s.currentStatus === statusFilter;
      const pName = patientMap[s.patientId]?.fullName || '';
      const dName = doctorMap[s.doctorId]?.fullName || '';
      const text = `${s.sagaCode || ''} ${s.idempotencyKey || ''} ${pName} ${dName} ${s.failureReason || ''}`.toLowerCase();
      return matchStatus && (!effectiveSearch || text.includes(effectiveSearch));
    });
  }, [sagas, statusFilter, patientMap, doctorMap, effectiveSearch]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const stats = useMemo(() => {
    const completed = sagas.filter((s) => s.currentStatus === 'COMPLETED').length;
    const failed = sagas.filter((s) => s.currentStatus === 'FAILED').length;
    const inProgress = sagas.filter(
      (s) => s.currentStatus !== 'COMPLETED' && s.currentStatus !== 'FAILED',
    ).length;
    return { total: sagas.length, completed, failed, inProgress };
  }, [sagas]);

  const handleLookupByCode = async (e) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    setLookupLoading(true);
    try {
      const saga = await bookingService.getSagaByCode(lookupCode.trim());
      setDetailSaga(saga);
    } catch (err) {
      showErrorAlert('Không tìm thấy giao dịch Saga', err?.message);
    } finally {
      setLookupLoading(false);
    }
  };

  const openTriggerModal = () => {
    const firstDoc = doctors[0];
    setBookingForm({
      ...EMPTY_BOOKING_FORM,
      patientId: patients[0]?.id || '',
      doctorId: firstDoc?.id || '',
      paymentAmount: firstDoc?.consultationFee || '',
      idempotencyKey: `SAGA-ADMIN-${Date.now()}`,
    });
    setTriggerOpen(true);
  };

  const handleDoctorChange = (docId) => {
    const found = doctors.find((d) => String(d.id) === String(docId));
    setBookingForm((prev) => ({
      ...prev,
      doctorId: docId,
      paymentAmount: found?.consultationFee ?? prev.paymentAmount,
    }));
  };

  const handleTriggerSubmit = async (e) => {
    e.preventDefault();
    setSubmittingBooking(true);
    try {
      const idempKey = bookingForm.idempotencyKey.trim() || undefined;
      const payload = {
        patientId: Number(bookingForm.patientId),
        doctorId: Number(bookingForm.doctorId),
        appointmentDate: bookingForm.appointmentDate,
        startTime: bookingForm.startTime,
        endTime: bookingForm.endTime,
        reason: bookingForm.reason.trim() || null,
        discountAmount: Number(bookingForm.discountAmount || 0),
        paymentMethod: bookingForm.paymentMethod,
        paymentAmount: bookingForm.paymentAmount ? Number(bookingForm.paymentAmount) : null,
        paymentStatus: bookingForm.paymentStatus,
        transactionReference: bookingForm.transactionReference.trim() || null,
        idempotencyKey: idempKey || null,
      };

      const res = await bookingService.bookAppointmentSaga(payload, idempKey);
      await showSuccessAlert(
        `Saga ${res?.sagaCode || ''} — ${res?.sagaStatus || 'Đã xử lý'}`,
        res?.message || 'Giao dịch Saga đặt lịch đã thực thi.',
      );
      setTriggerOpen(false);
      fetchData();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Giao dịch Saga thất bại', msg);
      fetchData();
    } finally {
      setSubmittingBooking(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiActivity />}
            tone="blue"
            label="Tổng giao dịch Saga"
            value={stats.total}
            subText="Booking Orchestrator"
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCheckCircle />}
            tone="green"
            label="Hoàn tất (COMPLETED)"
            value={stats.completed}
            subText="Đồng bộ Clinic & Billing"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiShield />}
            tone="purple"
            label="Đang xử lý"
            value={stats.inProgress}
            subText="Đang chạy / Hoàn tác"
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiAlertTriangle />}
            tone="amber"
            label="Thất bại (FAILED)"
            value={stats.failed}
            subText="Đã kích hoạt hoàn tác"
            subMuted={stats.failed === 0}
          />
        </div>
      </div>

      {/* Tra cứu nhanh theo mã Saga */}
      <div className="admin-card p-3 p-md-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <form onSubmit={handleLookupByCode} className="d-flex flex-wrap align-items-center gap-2">
            <span className="small fw-semibold text-dark">Tra cứu nhanh mã Saga:</span>
            <input
              type="text"
              className="form-control form-control-sm"
              style={{ width: 240 }}
              placeholder="Nhập sagaCode (VD: SAGA-...)"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-sm btn-outline-primary"
              disabled={lookupLoading || !lookupCode.trim()}
            >
              {lookupLoading ? 'Đang tra cứu...' : 'Tra cứu'}
            </button>
          </form>

          <button
            type="button"
            className="btn btn-sm btn-primary fw-medium d-inline-flex align-items-center gap-1"
            onClick={openTriggerModal}
          >
            <FiPlay size={14} />
            Chạy thử Booking Saga
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Đang tải danh sách giao dịch Saga..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : (
        <div className="admin-card overflow-hidden">
          <div className="p-3 p-md-4 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <div className="position-relative" style={{ width: 240 }}>
                <input
                  type="text"
                  className="form-control form-control-sm ps-3 pe-4"
                  placeholder="Tìm mã Saga, bệnh nhân, lỗi..."
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setCurrentPage(1);
                  }}
                />
                <FiSearch
                  size={14}
                  className="position-absolute top-50 end-0 translate-middle-y me-2 text-muted"
                />
              </div>

              <select
                className="form-select form-select-sm"
                style={{ width: 200 }}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả trạng thái Saga</option>
                {Object.entries(SAGA_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="btn btn-sm btn-light border"
              onClick={fetchData}
            >
              <FiRefreshCw size={14} className="me-1" />
              Làm mới
            </button>
          </div>

          <div className="table-responsive">
            <table className="table admin-table">
              <thead>
                <tr>
                  <th>Mã Saga</th>
                  <th>Bệnh nhân / Bác sĩ</th>
                  <th>Liên kết bản ghi</th>
                  <th>Trạng thái</th>
                  <th>Lý do lỗi / Hoàn tác</th>
                  <th>Thời gian</th>
                  <th className="text-end">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-muted py-4">
                      Chưa có giao dịch Saga nào.
                    </td>
                  </tr>
                ) : (
                  paginated.map((saga) => {
                    const st = SAGA_STATUS[saga.currentStatus] || {
                      label: saga.currentStatus,
                      badge: 'secondary',
                    };
                    const pat = patientMap[saga.patientId];
                    const doc = doctorMap[saga.doctorId];
                    return (
                      <tr key={saga.id}>
                        <td>
                          <div className="fw-semibold text-primary">{saga.sagaCode}</div>
                          <div className="text-muted small">ID #{saga.id}</div>
                        </td>
                        <td>
                          <div className="fw-semibold text-dark">
                            {pat ? pat.fullName : `BN #${saga.patientId}`}
                          </div>
                          <div className="text-muted small">
                            {doc ? doc.fullName : `BS #${saga.doctorId}`}
                          </div>
                        </td>
                        <td className="small">
                          <div>Lịch: {saga.appointmentId ? `#${saga.appointmentId}` : '—'}</div>
                          <div>
                            HĐ: {saga.invoiceId ? `#${saga.invoiceId}` : '—'} · TT:{' '}
                            {saga.paymentId ? `#${saga.paymentId}` : '—'}
                          </div>
                        </td>
                        <td>
                          <StatusBadge label={st.label} variant={st.badge} />
                        </td>
                        <td style={{ maxWidth: 230 }}>
                          <div className="small text-truncate text-danger">
                            {saga.failureReason || '—'}
                          </div>
                        </td>
                        <td className="small text-muted">{formatDateTime(saga.createdAt)}</td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="admin-action-btn"
                            title="Xem chi tiết tiến trình Saga"
                            onClick={() => setDetailSaga(saga)}
                          >
                            <FiEye size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <PaginationBar
            totalItems={filtered.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      )}

      {/* Modal Chi tiết tiến trình Saga */}
      <AdminModal
        open={Boolean(detailSaga)}
        title={detailSaga ? `Chi tiết Saga — ${detailSaga.sagaCode}` : 'Chi tiết Saga'}
        size="lg"
        onClose={() => setDetailSaga(null)}
        footer={
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setDetailSaga(null)}
          >
            Đóng
          </button>
        }
      >
        {detailSaga && (
          <div className="d-flex flex-column gap-3 small">
            <div className="d-flex flex-wrap gap-2">
              {SAGA_STEPS.map((step, idx) => {
                const currentIdx = SAGA_STEPS.indexOf(detailSaga.currentStatus);
                const isFailed =
                  detailSaga.currentStatus === 'FAILED' ||
                  detailSaga.currentStatus === 'COMPENSATING';
                const reached = !isFailed && currentIdx >= idx;
                return (
                  <span
                    key={step}
                    className={`badge rounded-pill px-2 py-1 ${
                      reached
                        ? 'text-bg-success'
                        : isFailed && idx === 0
                          ? 'text-bg-danger'
                          : 'text-bg-light border text-muted'
                    }`}
                  >
                    {idx + 1}. {SAGA_STATUS[step]?.label || step}
                  </span>
                );
              })}
            </div>

            <div className="row g-3 p-3 bg-light rounded-3 border">
              <div className="col-md-6">
                <div className="text-muted">Trạng thái hiện tại</div>
                <StatusBadge
                  label={SAGA_STATUS[detailSaga.currentStatus]?.label || detailSaga.currentStatus}
                  variant={SAGA_STATUS[detailSaga.currentStatus]?.badge || 'secondary'}
                />
              </div>
              <div className="col-md-6">
                <div className="text-muted">Idempotency Key</div>
                <div className="fw-semibold font-monospace">
                  {detailSaga.idempotencyKey || '—'}
                </div>
              </div>
              <div className="col-md-4">
                <div className="text-muted">Appointment ID</div>
                <div className="fw-semibold">{detailSaga.appointmentId || '—'}</div>
              </div>
              <div className="col-md-4">
                <div className="text-muted">Invoice ID</div>
                <div className="fw-semibold">{detailSaga.invoiceId || '—'}</div>
              </div>
              <div className="col-md-4">
                <div className="text-muted">Payment ID</div>
                <div className="fw-semibold">{detailSaga.paymentId || '—'}</div>
              </div>
              <div className="col-md-6">
                <div className="text-muted">Tạo lúc</div>
                <div className="fw-medium">{formatDateTime(detailSaga.createdAt)}</div>
              </div>
              <div className="col-md-6">
                <div className="text-muted">Cập nhật lúc</div>
                <div className="fw-medium">{formatDateTime(detailSaga.updatedAt)}</div>
              </div>
            </div>

            {detailSaga.failureReason && (
              <div className="alert alert-danger py-2 mb-0">
                <div className="fw-semibold">Nguyên nhân thất bại:</div>
                <div>{detailSaga.failureReason}</div>
              </div>
            )}

            {detailSaga.compensationDetails && (
              <div className="alert alert-warning py-2 mb-0">
                <div className="fw-semibold">Chi tiết hoàn tác (Compensation):</div>
                <div>{detailSaga.compensationDetails}</div>
              </div>
            )}
          </div>
        )}
      </AdminModal>

      {/* Modal Chạy thử Booking Saga */}
      <AdminModal
        open={triggerOpen}
        title="Kích hoạt giao dịch Đặt lịch Saga (POST /api/booking/appointments)"
        size="lg"
        onClose={() => setTriggerOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light border btn-sm"
              onClick={() => setTriggerOpen(false)}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="trigger-saga-form"
              className="btn btn-primary btn-sm"
              disabled={submittingBooking}
            >
              {submittingBooking ? 'Đang điều phối Saga...' : 'Thực thi Saga'}
            </button>
          </>
        }
      >
        <form id="trigger-saga-form" onSubmit={handleTriggerSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Bệnh nhân <span className="text-danger">*</span>
              </label>
              <select
                className="form-select"
                required
                value={bookingForm.patientId}
                onChange={(e) => setBookingForm({ ...bookingForm, patientId: e.target.value })}
              >
                <option value="">-- Chọn bệnh nhân --</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} — {p.phone || `#${p.id}`}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Bác sĩ <span className="text-danger">*</span>
              </label>
              <select
                className="form-select"
                required
                value={bookingForm.doctorId}
                onChange={(e) => handleDoctorChange(e.target.value)}
              >
                <option value="">-- Chọn bác sĩ --</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} ({d.specialtyName})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">
                Ngày khám <span className="text-danger">*</span>
              </label>
              <input
                type="date"
                required
                className="form-control"
                value={bookingForm.appointmentDate}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, appointmentDate: e.target.value })
                }
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">
                Giờ bắt đầu <span className="text-danger">*</span>
              </label>
              <input
                type="time"
                required
                className="form-control"
                value={bookingForm.startTime}
                onChange={(e) => setBookingForm({ ...bookingForm, startTime: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">
                Giờ kết thúc <span className="text-danger">*</span>
              </label>
              <input
                type="time"
                required
                className="form-control"
                value={bookingForm.endTime}
                onChange={(e) => setBookingForm({ ...bookingForm, endTime: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">
                Phương thức TT <span className="text-danger">*</span>
              </label>
              <select
                className="form-select"
                required
                value={bookingForm.paymentMethod}
                onChange={(e) => setBookingForm({ ...bookingForm, paymentMethod: e.target.value })}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Số tiền TT (VNĐ)</label>
              <input
                type="number"
                min={1}
                className="form-control"
                value={bookingForm.paymentAmount}
                onChange={(e) => setBookingForm({ ...bookingForm, paymentAmount: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">
                Mô phỏng kết quả TT <span className="text-danger">*</span>
              </label>
              <select
                className="form-select"
                required
                value={bookingForm.paymentStatus}
                onChange={(e) => setBookingForm({ ...bookingForm, paymentStatus: e.target.value })}
              >
                <option value="SUCCESS">SUCCESS (Thành công)</option>
                <option value="FAILED">FAILED (Thử hoàn tác Saga)</option>
                <option value="PENDING">PENDING</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Idempotency-Key</label>
              <input
                type="text"
                className="form-control font-monospace"
                value={bookingForm.idempotencyKey}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, idempotencyKey: e.target.value })
                }
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Lý do khám</label>
              <input
                type="text"
                className="form-control"
                placeholder="Khám tổng quát / tái khám..."
                value={bookingForm.reason}
                onChange={(e) => setBookingForm({ ...bookingForm, reason: e.target.value })}
              />
            </div>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
