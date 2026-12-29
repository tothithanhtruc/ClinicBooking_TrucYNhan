import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FiEdit2,
  FiEye,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
  FiUserCheck,
  FiUsers,
  FiUserX,
} from 'react-icons/fi';
import clinicService from '../../../services/clinicService';
import StatCard from '../../../components/shared/StatCard';
import StatusBadge from '../../../components/shared/StatusBadge';
import PaginationBar from '../../../components/shared/PaginationBar';
import AdminModal from '../../../components/shared/AdminModal';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorState from '../../../components/common/ErrorState';
import { formatDate, formatDateTime } from '../../../utils/formatters';
import {
  showConfirmAlert,
  showErrorAlert,
  showSuccessAlert,
} from '../../../utils/alerts';

const EMPTY_FORM = {
  fullName: '',
  dateOfBirth: '',
  gender: 'Nam',
  phone: '',
  email: '',
  address: '',
  status: 'ACTIVE',
};

export default function PatientManagement() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [detailPatient, setDetailPatient] = useState(null);

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await clinicService.getPatients();
      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách bệnh nhân.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPatients();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchPatients]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return patients.filter((p) => {
      const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;
      const haystack = `${p.fullName || ''} ${p.phone || ''} ${p.email || ''} ${p.address || ''}`.toLowerCase();
      return matchStatus && (!q || haystack.includes(q));
    });
  }, [patients, keyword, statusFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const activeCount = useMemo(
    () => patients.filter((p) => p.status !== 'INACTIVE').length,
    [patients],
  );

  const openCreateModal = () => {
    setEditingPatient(null);
    setFormData(EMPTY_FORM);
    setFormModalOpen(true);
  };

  const openEditModal = (patient) => {
    setEditingPatient(patient);
    setFormData({
      fullName: patient.fullName || '',
      dateOfBirth: patient.dateOfBirth || '',
      gender: patient.gender || 'Nam',
      phone: patient.phone || '',
      email: patient.email || '',
      address: patient.address || '',
      status: patient.status || 'ACTIVE',
    });
    setFormModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        dateOfBirth: formData.dateOfBirth || null,
        gender: formData.gender || null,
        phone: formData.phone.trim(),
        email: formData.email.trim() || null,
        address: formData.address.trim() || null,
        status: formData.status || 'ACTIVE',
      };

      if (editingPatient) {
        await clinicService.updatePatient(editingPatient.id, payload);
        await showSuccessAlert('Cập nhật thành công', 'Đã lưu thông tin bệnh nhân.');
      } else {
        await clinicService.createPatient(payload);
        await showSuccessAlert('Thêm mới thành công', 'Đã tạo hồ sơ bệnh nhân mới.');
      }
      setFormModalOpen(false);
      fetchPatients();
    } catch (err) {
      const fieldMsg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể lưu bệnh nhân', fieldMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (patient) => {
    const confirmed = await showConfirmAlert({
      title: 'Ngừng hoạt động bệnh nhân?',
      text: `Bệnh nhân "${patient.fullName}" sẽ được chuyển sang trạng thái ngừng hoạt động.`,
      confirmButtonText: 'Xác nhận',
    });
    if (!confirmed) return;

    try {
      await clinicService.deactivatePatient(patient.id);
      await showSuccessAlert('Thành công', 'Đã ngừng hoạt động hồ sơ bệnh nhân.');
      fetchPatients();
    } catch (err) {
      showErrorAlert('Thao tác thất bại', err?.message);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiUsers />}
            tone="blue"
            label="Tổng hồ sơ bệnh nhân"
            value={patients.length}
            subText="Dữ liệu từ Clinic Service"
            subMuted
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiUserCheck />}
            tone="green"
            label="Đang hoạt động"
            value={activeCount}
            subText="Có thể đặt lịch khám"
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiUserX />}
            tone="amber"
            label="Ngừng hoạt động"
            value={patients.length - activeCount}
            subText="Hồ sơ đã khóa mềm"
            subMuted
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Đang tải danh sách bệnh nhân..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchPatients} />
      ) : (
        <div className="admin-card overflow-hidden">
          <div className="p-3 p-md-4 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <div className="position-relative" style={{ width: 260 }}>
                <input
                  type="text"
                  className="form-control form-control-sm ps-3 pe-4"
                  placeholder="Tìm theo tên, SĐT, email..."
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
                style={{ width: 170 }}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="ACTIVE">Đang hoạt động</option>
                <option value="INACTIVE">Ngừng hoạt động</option>
              </select>
            </div>

            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-sm btn-light border"
                onClick={fetchPatients}
              >
                <FiRefreshCw size={14} className="me-1" />
                Làm mới
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary fw-medium d-inline-flex align-items-center gap-1"
                onClick={openCreateModal}
              >
                <FiPlus size={15} />
                Thêm bệnh nhân
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table admin-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Họ và tên</th>
                  <th>Giới tính</th>
                  <th>Ngày sinh</th>
                  <th>Số điện thoại</th>
                  <th>Email</th>
                  <th>Trạng thái</th>
                  <th className="text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-muted py-4">
                      Không tìm thấy bệnh nhân phù hợp.
                    </td>
                  </tr>
                ) : (
                  paginated.map((patient, idx) => (
                    <tr key={patient.id}>
                      <td>{(currentPage - 1) * pageSize + idx + 1}</td>
                      <td>
                        <div className="fw-semibold text-dark">{patient.fullName}</div>
                        <div className="text-muted small">ID: #{patient.id}</div>
                      </td>
                      <td>{patient.gender || '—'}</td>
                      <td>{formatDate(patient.dateOfBirth)}</td>
                      <td>{patient.phone || '—'}</td>
                      <td>{patient.email || '—'}</td>
                      <td>
                        <StatusBadge
                          label={patient.status === 'INACTIVE' ? 'Ngừng hoạt động' : 'Đang hoạt động'}
                          variant={patient.status === 'INACTIVE' ? 'secondary' : 'success'}
                        />
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            className="admin-action-btn"
                            title="Xem chi tiết"
                            onClick={() => setDetailPatient(patient)}
                          >
                            <FiEye size={15} />
                          </button>
                          <button
                            type="button"
                            className="admin-action-btn"
                            title="Chỉnh sửa"
                            onClick={() => openEditModal(patient)}
                          >
                            <FiEdit2 size={15} />
                          </button>
                          {patient.status !== 'INACTIVE' && (
                            <button
                              type="button"
                              className="admin-action-btn danger"
                              title="Ngừng hoạt động"
                              onClick={() => handleDeactivate(patient)}
                            >
                              <FiTrash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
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

      {/* Modal Thêm / Sửa */}
      <AdminModal
        open={formModalOpen}
        title={editingPatient ? 'Cập nhật thông tin bệnh nhân' : 'Thêm bệnh nhân mới'}
        size="lg"
        onClose={() => setFormModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light border btn-sm"
              onClick={() => setFormModalOpen(false)}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="patient-form"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? 'Đang lưu...' : editingPatient ? 'Lưu thay đổi' : 'Tạo hồ sơ'}
            </button>
          </>
        }
      >
        <form id="patient-form" onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Họ và tên <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="Nguyễn Văn An"
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Số điện thoại <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="0901234567"
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Ngày sinh</label>
              <input
                type="date"
                className="form-control"
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Giới tính</label>
              <select
                className="form-select"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Trạng thái</label>
              <select
                className="form-select"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="ACTIVE">Đang hoạt động</option>
                <option value="INACTIVE">Ngừng hoạt động</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Email</label>
              <input
                type="email"
                className="form-control"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="benhnhan@email.com"
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Địa chỉ</label>
              <input
                type="text"
                className="form-control"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Quận 1, TP. Hồ Chí Minh"
              />
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Modal Chi tiết */}
      <AdminModal
        open={Boolean(detailPatient)}
        title="Chi tiết hồ sơ bệnh nhân"
        onClose={() => setDetailPatient(null)}
        footer={
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setDetailPatient(null)}
          >
            Đóng
          </button>
        }
      >
        {detailPatient && (
          <div className="row g-3 small">
            <div className="col-6">
              <div className="text-muted">Mã bệnh nhân</div>
              <div className="fw-semibold">#{detailPatient.id}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Trạng thái</div>
              <StatusBadge
                label={detailPatient.status === 'INACTIVE' ? 'Ngừng hoạt động' : 'Đang hoạt động'}
                variant={detailPatient.status === 'INACTIVE' ? 'secondary' : 'success'}
              />
            </div>
            <div className="col-6">
              <div className="text-muted">Họ và tên</div>
              <div className="fw-semibold">{detailPatient.fullName}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Giới tính / Ngày sinh</div>
              <div className="fw-semibold">
                {detailPatient.gender || '—'} · {formatDate(detailPatient.dateOfBirth)}
              </div>
            </div>
            <div className="col-6">
              <div className="text-muted">Số điện thoại</div>
              <div className="fw-semibold">{detailPatient.phone || '—'}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Email</div>
              <div className="fw-semibold">{detailPatient.email || '—'}</div>
            </div>
            <div className="col-12">
              <div className="text-muted">Địa chỉ</div>
              <div className="fw-semibold">{detailPatient.address || '—'}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Ngày tạo</div>
              <div>{formatDateTime(detailPatient.createdAt)}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Cập nhật gần nhất</div>
              <div>{formatDateTime(detailPatient.updatedAt)}</div>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
