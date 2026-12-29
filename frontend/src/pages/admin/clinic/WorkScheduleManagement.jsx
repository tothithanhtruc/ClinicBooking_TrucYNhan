import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiEdit2,
  FiEye,
  FiPlus,
  FiRefreshCw,
  FiTrash2,
} from 'react-icons/fi';
import clinicService from '../../../services/clinicService';
import StatCard from '../../../components/shared/StatCard';
import StatusBadge from '../../../components/shared/StatusBadge';
import PaginationBar from '../../../components/shared/PaginationBar';
import AdminModal from '../../../components/shared/AdminModal';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorState from '../../../components/common/ErrorState';
import { formatDate, formatTime } from '../../../utils/formatters';
import {
  showConfirmAlert,
  showErrorAlert,
  showSuccessAlert,
} from '../../../utils/alerts';

const EMPTY_FORM = {
  doctorId: '',
  workDate: '',
  startTime: '08:00',
  endTime: '12:00',
  slotDurationMinutes: 30,
  maxBookings: 1,
  status: 'AVAILABLE',
};

const SCHEDULE_STATUS_MAP = {
  AVAILABLE: { label: 'Khả dụng', variant: 'success' },
  BOOKED: { label: 'Đã kín', variant: 'warning' },
  CANCELLED: { label: 'Đã hủy', variant: 'danger' },
};

export default function WorkScheduleManagement() {
  const [schedules, setSchedules] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [doctorFilter, setDoctorFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [slotsModal, setSlotsModal] = useState({ open: false, schedule: null, slots: [], loading: false });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [scheds, docs] = await Promise.all([
        clinicService.getWorkSchedules(),
        clinicService.getDoctors(),
      ]);
      setSchedules(Array.isArray(scheds) ? scheds : []);
      setDoctors(Array.isArray(docs) ? docs : []);
    } catch (err) {
      setError(err?.message || 'Không thể tải lịch làm việc bác sĩ.');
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
    return schedules.filter((item) => {
      const matchDoc =
        doctorFilter === 'ALL' || String(item.doctorId) === String(doctorFilter);
      const matchDate = !dateFilter || item.workDate === dateFilter;
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
      return matchDoc && matchDate && matchStatus;
    });
  }, [schedules, doctorFilter, dateFilter, statusFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const availableCount = useMemo(
    () => schedules.filter((s) => s.status === 'AVAILABLE').length,
    [schedules],
  );

  const openCreate = () => {
    setEditing(null);
    setFormData({
      ...EMPTY_FORM,
      doctorId: doctors[0]?.id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setFormData({
      doctorId: item.doctorId || '',
      workDate: item.workDate || '',
      startTime: formatTime(item.startTime),
      endTime: formatTime(item.endTime),
      slotDurationMinutes: item.slotDurationMinutes ?? 30,
      maxBookings: item.maxBookings ?? 1,
      status: item.status || 'AVAILABLE',
    });
    setModalOpen(true);
  };

  const handleOpenSlots = async (schedule) => {
    setSlotsModal({ open: true, schedule, slots: [], loading: true });
    try {
      const slots = await clinicService.getScheduleSlots(schedule.id);
      setSlotsModal({
        open: true,
        schedule,
        slots: Array.isArray(slots) ? slots : [],
        loading: false,
      });
    } catch (err) {
      setSlotsModal((prev) => ({ ...prev, loading: false }));
      showErrorAlert('Không thể tải khung giờ khám', err?.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        doctorId: Number(formData.doctorId),
        workDate: formData.workDate,
        startTime: formData.startTime,
        endTime: formData.endTime,
        slotDurationMinutes: Number(formData.slotDurationMinutes || 30),
        maxBookings: Number(formData.maxBookings || 1),
        status: formData.status || 'AVAILABLE',
      };
      if (editing) {
        await clinicService.updateWorkSchedule(editing.id, payload);
        await showSuccessAlert('Thành công', 'Đã cập nhật lịch làm việc.');
      } else {
        await clinicService.createWorkSchedule(payload);
        await showSuccessAlert('Thành công', 'Đã tạo lịch làm việc mới.');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể lưu lịch làm việc', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item) => {
    const confirmed = await showConfirmAlert({
      title: 'Xóa lịch làm việc?',
      text: `Xóa ca làm việc ngày ${formatDate(item.workDate)} của ${item.doctorName || `BS #${item.doctorId}`}?`,
      confirmButtonText: 'Xóa',
    });
    if (!confirmed) return;

    try {
      await clinicService.deleteWorkSchedule(item.id);
      await showSuccessAlert('Đã xóa', 'Lịch làm việc đã được xóa.');
      fetchData();
    } catch (err) {
      showErrorAlert('Không thể xóa lịch làm việc', err?.message);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiCalendar />}
            tone="blue"
            label="Tổng ca làm việc"
            value={schedules.length}
            subText="Tất cả lịch phân công"
            subMuted
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiCheckCircle />}
            tone="green"
            label="Ca đang khả dụng"
            value={availableCount}
            subText="Mở đặt lịch trực tuyến"
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiClock />}
            tone="purple"
            label="Bác sĩ có lịch"
            value={new Set(schedules.map((s) => s.doctorId)).size}
            subText={`Trên tổng ${doctors.length} bác sĩ`}
            subMuted
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Đang tải lịch làm việc..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : (
        <div className="admin-card overflow-hidden">
          <div className="p-3 p-md-4 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <select
                className="form-select form-select-sm"
                style={{ width: 210 }}
                value={doctorFilter}
                onChange={(e) => {
                  setDoctorFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả bác sĩ</option>
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.fullName}
                  </option>
                ))}
              </select>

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
                style={{ width: 150 }}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Mọi trạng thái</option>
                <option value="AVAILABLE">Khả dụng</option>
                <option value="BOOKED">Đã kín</option>
                <option value="CANCELLED">Đã hủy</option>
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
                onClick={openCreate}
              >
                <FiPlus size={15} />
                Tạo lịch làm việc
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table admin-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Bác sĩ</th>
                  <th>Chuyên khoa</th>
                  <th>Ngày làm việc</th>
                  <th>Khung giờ</th>
                  <th>Slot / Tối đa</th>
                  <th>Trạng thái</th>
                  <th className="text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-muted py-4">
                      Chưa có lịch làm việc phù hợp.
                    </td>
                  </tr>
                ) : (
                  paginated.map((item, idx) => {
                    const st = SCHEDULE_STATUS_MAP[item.status] || {
                      label: item.status,
                      variant: 'secondary',
                    };
                    return (
                      <tr key={item.id}>
                        <td>{(currentPage - 1) * pageSize + idx + 1}</td>
                        <td className="fw-semibold text-dark">
                          {item.doctorName || `BS #${item.doctorId}`}
                        </td>
                        <td>{item.specialtyName || '—'}</td>
                        <td>{formatDate(item.workDate)}</td>
                        <td className="fw-medium">
                          {formatTime(item.startTime)} - {formatTime(item.endTime)}
                        </td>
                        <td>
                          {item.slotDurationMinutes} phút / {item.maxBookings} lượt
                        </td>
                        <td>
                          <StatusBadge label={st.label} variant={st.variant} />
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="admin-action-btn"
                              title="Xem các khung giờ (slots)"
                              onClick={() => handleOpenSlots(item)}
                            >
                              <FiEye size={15} />
                            </button>
                            <button
                              type="button"
                              className="admin-action-btn"
                              title="Chỉnh sửa"
                              onClick={() => openEdit(item)}
                            >
                              <FiEdit2 size={15} />
                            </button>
                            <button
                              type="button"
                              className="admin-action-btn danger"
                              title="Xóa"
                              onClick={() => handleDelete(item)}
                            >
                              <FiTrash2 size={15} />
                            </button>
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

      {/* Modal Tạo / Sửa */}
      <AdminModal
        open={modalOpen}
        title={editing ? 'Cập nhật lịch làm việc' : 'Tạo lịch làm việc bác sĩ'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light border btn-sm"
              onClick={() => setModalOpen(false)}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="schedule-form"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo lịch'}
            </button>
          </>
        }
      >
        <form id="schedule-form" onSubmit={handleSubmit}>
          <div className="row g-3">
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
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.fullName} ({doc.specialtyName})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Ngày làm việc <span className="text-danger">*</span>
              </label>
              <input
                type="date"
                className="form-control"
                required
                value={formData.workDate}
                onChange={(e) => setFormData({ ...formData, workDate: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Trạng thái</label>
              <select
                className="form-select"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="AVAILABLE">Khả dụng</option>
                <option value="BOOKED">Đã kín</option>
                <option value="CANCELLED">Đã hủy</option>
              </select>
            </div>
            <div className="col-md-6">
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
            <div className="col-md-6">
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
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Thời lượng mỗi slot (phút)</label>
              <input
                type="number"
                min={5}
                max={480}
                className="form-control"
                value={formData.slotDurationMinutes}
                onChange={(e) =>
                  setFormData({ ...formData, slotDurationMinutes: e.target.value })
                }
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Số lượt tối đa / slot</label>
              <input
                type="number"
                min={1}
                className="form-control"
                value={formData.maxBookings}
                onChange={(e) => setFormData({ ...formData, maxBookings: e.target.value })}
              />
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Modal Xem khung giờ Slots */}
      <AdminModal
        open={slotsModal.open}
        title={
          slotsModal.schedule
            ? `Khung giờ khám — ${slotsModal.schedule.doctorName} (${formatDate(slotsModal.schedule.workDate)})`
            : 'Khung giờ khám'
        }
        onClose={() => setSlotsModal({ open: false, schedule: null, slots: [], loading: false })}
        footer={
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              setSlotsModal({ open: false, schedule: null, slots: [], loading: false })
            }
          >
            Đóng
          </button>
        }
      >
        {slotsModal.loading ? (
          <LoadingSpinner message="Đang chia khung giờ..." />
        ) : slotsModal.slots.length === 0 ? (
          <div className="text-center text-muted py-4 small">
            Không có khung giờ nào trong ca làm việc này.
          </div>
        ) : (
          <div className="row g-2">
            {slotsModal.slots.map((slot, idx) => (
              <div key={`${slot.startTime}-${idx}`} className="col-6 col-sm-4">
                <div className="border rounded-3 p-2 text-center bg-light">
                  <div className="fw-semibold small text-primary">
                    {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                  </div>
                  <div className="text-muted" style={{ fontSize: 11 }}>
                    Tối đa {slot.maxBookings} lượt
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminModal>
    </div>
  );
}
