import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiEye,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiX,
} from 'react-icons/fi';
import clinicService from '../../../services/clinicService';
import StatCard from '../../../components/shared/StatCard';
import StatusBadge from '../../../components/shared/StatusBadge';
import PaginationBar from '../../../components/shared/PaginationBar';
import AdminModal from '../../../components/shared/AdminModal';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorState from '../../../components/common/ErrorState';
import { APPOINTMENT_STATUS } from '../../../utils/constants';
import { formatCurrency, formatDate, formatTime } from '../../../utils/formatters';
import {
  showConfirmAlert,
  showErrorAlert,
  showSuccessAlert,
} from '../../../utils/alerts';

const EMPTY_FORM = {
  patientId: '',
  doctorId: '',
  appointmentDate: '',
  startTime: '08:00',
  endTime: '08:30',
  reason: '',
};

export default function AppointmentManagement() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [detailItem, setDetailItem] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [appts, pats, docs] = await Promise.all([
        clinicService.getAppointments(),
        clinicService.getPatients(),
        clinicService.getDoctors(),
      ]);
      setAppointments(Array.isArray(appts) ? appts : []);
      setPatients(Array.isArray(pats) ? pats : []);
      setDoctors(Array.isArray(docs) ? docs : []);
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách lịch khám.');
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

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return appointments.filter((item) => {
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchDate = !dateFilter || item.appointmentDate === dateFilter;
      const text = `${item.patientName || ''} ${item.patientPhone || ''} ${item.doctorName || ''} ${item.specialtyName || ''} ${item.reason || ''}`.toLowerCase();
      return matchStatus && matchDate && (!q || text.includes(q));
    });
  }, [appointments, keyword, statusFilter, dateFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const counts = useMemo(() => {
    return {
      pending: appointments.filter((a) => a.status === 'PENDING').length,
      confirmed: appointments.filter((a) => a.status === 'CONFIRMED').length,
      completed: appointments.filter((a) => a.status === 'COMPLETED').length,
    };
  }, [appointments]);

  const handleConfirm = async (item) => {
    const ok = await showConfirmAlert({
      title: 'Xác nhận lịch khám?',
      text: `Xác nhận lịch khám #${item.id} của bệnh nhân ${item.patientName || `#${item.patientId}`}?`,
      confirmButtonText: 'Xác nhận',
      icon: 'question',
    });
    if (!ok) return;

    try {
      await clinicService.confirmAppointment(item.id);
      await showSuccessAlert('Thành công', 'Lịch khám đã được xác nhận.');
      fetchData();
    } catch (err) {
      showErrorAlert('Không thể xác nhận lịch khám', err?.message);
    }
  };

  const handleCancel = async (item) => {
    const ok = await showConfirmAlert({
      title: 'Hủy lịch khám?',
      text: `Bạn có chắc chắn muốn hủy lịch khám #${item.id}?`,
      confirmButtonText: 'Hủy lịch',
    });
    if (!ok) return;

    try {
      await clinicService.cancelAppointment(item.id);
      await showSuccessAlert('Đã hủy', 'Lịch khám đã chuyển sang trạng thái hủy.');
      fetchData();
    } catch (err) {
      showErrorAlert('Không thể hủy lịch khám', err?.message);
    }
  };

  const handleComplete = async (item) => {
    const ok = await showConfirmAlert({
      title: 'Đánh dấu hoàn thành?',
      text: `Chuyển lịch khám #${item.id} sang trạng thái COMPLETED?`,
      confirmButtonText: 'Hoàn thành',
      icon: 'question',
    });
    if (!ok) return;

    try {
      await clinicService.updateAppointmentStatus(item.id, 'COMPLETED');
      await showSuccessAlert('Thành công', 'Đã cập nhật lịch khám sang hoàn thành.');
      fetchData();
    } catch (err) {
      showErrorAlert(
        'Không thể cập nhật trạng thái (PATCH)',
        `${err?.message || 'Lỗi kết nối.'}\nLưu ý: API Gateway cần cho phép phương thức PATCH cho /api/clinic/**.`,
      );
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await clinicService.createAppointment({
        patientId: Number(formData.patientId),
        doctorId: Number(formData.doctorId),
        appointmentDate: formData.appointmentDate,
        startTime: formData.startTime,
        endTime: formData.endTime,
        reason: formData.reason.trim() || null,
      });
      await showSuccessAlert('Thành công', 'Đã tiếp nhận và tạo lịch khám mới.');
      setCreateOpen(false);
      setFormData(EMPTY_FORM);
      fetchData();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể tạo lịch khám', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCalendar />}
            tone="blue"
            label="Tổng lịch khám"
            value={appointments.length}
            subText="Toàn bộ phòng khám"
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiClock />}
            tone="amber"
            label="Chờ xác nhận"
            value={counts.pending}
            subText="Cần lễ tân duyệt"
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCheck />}
            tone="purple"
            label="Đã xác nhận"
            value={counts.confirmed}
            subText="Chờ tiếp nhận khám"
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCheckCircle />}
            tone="green"
            label="Đã hoàn thành"
            value={counts.completed}
            subText="Hoàn tất lượt khám"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Đang tải danh sách lịch khám..." />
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
                  placeholder="Tìm bệnh nhân, bác sĩ, lý do..."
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

              <input
                type="date"
                className="form-control form-control-sm"
                style={{ width: 160 }}
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setCurrentPage(1);
                }}
              />

              <select
                className="form-select form-select-sm"
                style={{ width: 165 }}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả trạng thái</option>
                {Object.entries(APPOINTMENT_STATUS).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-sm btn-light border"
                onClick={fetchData}
              >
                <FiRefreshCw size={14} className="me-1" />
                Làm mới
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary fw-medium d-inline-flex align-items-center gap-1"
                onClick={() => setCreateOpen(true)}
              >
                <FiPlus size={15} />
                Tiếp nhận lịch mới
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table admin-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Bệnh nhân</th>
                  <th>Bác sĩ / Chuyên khoa</th>
                  <th>Ngày & Giờ khám</th>
                  <th>Phí khám</th>
                  <th>Trạng thái</th>
                  <th className="text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-muted py-4">
                      Chưa có lịch khám nào phù hợp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  paginated.map((item, idx) => {
                    const st = APPOINTMENT_STATUS[item.status] || {
                      label: item.status,
                      badge: 'secondary',
                    };
                    return (
                      <tr key={item.id}>
                        <td>{(currentPage - 1) * pageSize + idx + 1}</td>
                        <td>
                          <div className="fw-semibold text-dark">
                            {item.patientName || `BN #${item.patientId}`}
                          </div>
                          <div className="text-muted small">{item.patientPhone || '—'}</div>
                        </td>
                        <td>
                          <div className="fw-medium">{item.doctorName || `BS #${item.doctorId}`}</div>
                          <div className="text-muted small">{item.specialtyName || '—'}</div>
                        </td>
                        <td>
                          <div>{formatDate(item.appointmentDate)}</div>
                          <div className="text-muted small">
                            {formatTime(item.startTime)} - {formatTime(item.endTime)}
                          </div>
                        </td>
                        <td className="fw-semibold">{formatCurrency(item.consultationFee)}</td>
                        <td>
                          <StatusBadge label={st.label} variant={st.badge} />
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="admin-action-btn"
                              title="Xem chi tiết"
                              onClick={() => setDetailItem(item)}
                            >
                              <FiEye size={15} />
                            </button>
                            {item.status === 'PENDING' && (
                              <button
                                type="button"
                                className="admin-action-btn success"
                                title="Xác nhận lịch khám"
                                onClick={() => handleConfirm(item)}
                              >
                                <FiCheck size={15} />
                              </button>
                            )}
                            {item.status === 'CONFIRMED' && (
                              <button
                                type="button"
                                className="admin-action-btn success"
                                title="Đánh dấu hoàn thành"
                                onClick={() => handleComplete(item)}
                              >
                                <FiCheckCircle size={15} />
                              </button>
                            )}
                            {(item.status === 'PENDING' || item.status === 'CONFIRMED') && (
                              <button
                                type="button"
                                className="admin-action-btn danger"
                                title="Hủy lịch khám"
                                onClick={() => handleCancel(item)}
                              >
                                <FiX size={15} />
                              </button>
                            )}
                          </div>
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

      {/* Modal Tiếp nhận / Tạo lịch mới */}
      <AdminModal
        open={createOpen}
        title="Tiếp nhận & tạo lịch khám mới"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light border btn-sm"
              onClick={() => setCreateOpen(false)}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="appointment-create-form"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? 'Đang tạo...' : 'Tạo lịch khám'}
            </button>
          </>
        }
      >
        <form id="appointment-create-form" onSubmit={handleCreateSubmit}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label small fw-semibold">
                Bệnh nhân <span className="text-danger">*</span>
              </label>
              <select
                className="form-select"
                required
                value={formData.patientId}
                onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
              >
                <option value="">-- Chọn bệnh nhân --</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} — {p.phone}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">
                Bác sĩ <span className="text-danger">*</span>
              </label>
              <select
                className="form-select"
                required
                value={formData.doctorId}
                onChange={(e) => setFormData({ ...formData, doctorId: e.target.value })}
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
                className="form-control"
                required
                value={formData.appointmentDate}
                onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">
                Giờ bắt đầu <span className="text-danger">*</span>
              </label>
              <input
                type="time"
                className="form-control"
                required
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">
                Giờ kết thúc <span className="text-danger">*</span>
              </label>
              <input
                type="time"
                className="form-control"
                required
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              />
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">Triệu chứng / Lý do khám</label>
              <textarea
                className="form-control"
                rows={3}
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="Mô tả triệu chứng ban đầu của bệnh nhân..."
              />
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Modal Chi tiết lịch khám */}
      <AdminModal
        open={Boolean(detailItem)}
        title={detailItem ? `Chi tiết lịch khám #${detailItem.id}` : 'Chi tiết lịch khám'}
        onClose={() => setDetailItem(null)}
        footer={
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setDetailItem(null)}
          >
            Đóng
          </button>
        }
      >
        {detailItem && (
          <div className="row g-3 small">
            <div className="col-6">
              <div className="text-muted">Bệnh nhân</div>
              <div className="fw-semibold">{detailItem.patientName || `BN #${detailItem.patientId}`}</div>
              <div className="text-muted">{detailItem.patientPhone || '—'}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Trạng thái</div>
              <StatusBadge
                label={APPOINTMENT_STATUS[detailItem.status]?.label || detailItem.status}
                variant={APPOINTMENT_STATUS[detailItem.status]?.badge || 'secondary'}
              />
            </div>
            <div className="col-6">
              <div className="text-muted">Bác sĩ</div>
              <div className="fw-semibold">{detailItem.doctorName || `BS #${detailItem.doctorId}`}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Chuyên khoa</div>
              <div className="fw-semibold">{detailItem.specialtyName || '—'}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Thời gian khám</div>
              <div className="fw-semibold">
                {formatDate(detailItem.appointmentDate)} · {formatTime(detailItem.startTime)} -{' '}
                {formatTime(detailItem.endTime)}
              </div>
            </div>
            <div className="col-6">
              <div className="text-muted">Phí khám dự kiến</div>
              <div className="fw-semibold text-primary">
                {formatCurrency(detailItem.consultationFee)}
              </div>
            </div>
            <div className="col-12">
              <div className="text-muted">Triệu chứng / Lý do khám</div>
              <div className="p-2 bg-light rounded border mt-1">
                {detailItem.reason || 'Không có ghi chú.'}
              </div>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
