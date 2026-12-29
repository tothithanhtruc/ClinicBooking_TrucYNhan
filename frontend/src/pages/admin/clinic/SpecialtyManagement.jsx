import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FiCheckCircle,
  FiEdit2,
  FiGrid,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiSlash,
  FiTrash2,
} from 'react-icons/fi';
import clinicService from '../../../services/clinicService';
import StatCard from '../../../components/shared/StatCard';
import StatusBadge from '../../../components/shared/StatusBadge';
import PaginationBar from '../../../components/shared/PaginationBar';
import AdminModal from '../../../components/shared/AdminModal';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorState from '../../../components/common/ErrorState';
import {
  showConfirmAlert,
  showErrorAlert,
  showSuccessAlert,
} from '../../../utils/alerts';

const EMPTY_FORM = {
  code: '',
  name: '',
  description: '',
  iconUrl: '',
  status: 'ACTIVE',
};

export default function SpecialtyManagement() {
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const fetchSpecialties = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await clinicService.getSpecialties();
      setSpecialties(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách chuyên khoa.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSpecialties();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchSpecialties]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return specialties.filter((item) => {
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const text = `${item.code || ''} ${item.name || ''} ${item.description || ''}`.toLowerCase();
      return matchStatus && (!q || text.includes(q));
    });
  }, [specialties, keyword, statusFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const activeCount = useMemo(
    () => specialties.filter((s) => s.status !== 'INACTIVE').length,
    [specialties],
  );

  const openCreate = () => {
    setEditing(null);
    setFormData(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setFormData({
      code: item.code || '',
      name: item.name || '',
      description: item.description || '',
      iconUrl: item.iconUrl || '',
      status: item.status || 'ACTIVE',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        code: formData.code.trim().toUpperCase(),
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        iconUrl: formData.iconUrl.trim() || null,
        status: formData.status || 'ACTIVE',
      };
      if (editing) {
        await clinicService.updateSpecialty(editing.id, payload);
        await showSuccessAlert('Thành công', 'Đã cập nhật chuyên khoa.');
      } else {
        await clinicService.createSpecialty(payload);
        await showSuccessAlert('Thành công', 'Đã thêm chuyên khoa mới.');
      }
      setModalOpen(false);
      fetchSpecialties();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể lưu chuyên khoa', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item) => {
    const confirmed = await showConfirmAlert({
      title: 'Xóa chuyên khoa?',
      text: `Bạn có chắc chắn muốn xóa chuyên khoa "${item.name}" (${item.code})?`,
      confirmButtonText: 'Xóa',
    });
    if (!confirmed) return;

    try {
      await clinicService.deleteSpecialty(item.id);
      await showSuccessAlert('Đã xóa', 'Chuyên khoa đã được xóa.');
      fetchSpecialties();
    } catch (err) {
      showErrorAlert('Không thể xóa chuyên khoa', err?.message);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiGrid />}
            tone="blue"
            label="Tổng chuyên khoa"
            value={specialties.length}
            subText="Danh mục phòng khám"
            subMuted
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiCheckCircle />}
            tone="green"
            label="Đang mở khám"
            value={activeCount}
            subText="Hiển thị trên trang đặt lịch"
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiSlash />}
            tone="amber"
            label="Tạm ngưng"
            value={specialties.length - activeCount}
            subText="Không nhận đặt lịch mới"
            subMuted
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Đang tải danh sách chuyên khoa..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchSpecialties} />
      ) : (
        <div className="admin-card overflow-hidden">
          <div className="p-3 p-md-4 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <div className="position-relative" style={{ width: 250 }}>
                <input
                  type="text"
                  className="form-control form-control-sm ps-3 pe-4"
                  placeholder="Tìm mã hoặc tên chuyên khoa..."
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
                <option value="INACTIVE">Tạm ngưng</option>
              </select>
            </div>

            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-sm btn-light border"
                onClick={fetchSpecialties}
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
                Thêm chuyên khoa
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table admin-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Mã chuyên khoa</th>
                  <th>Tên chuyên khoa</th>
                  <th>Mô tả</th>
                  <th>Trạng thái</th>
                  <th className="text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-muted py-4">
                      Chưa có chuyên khoa phù hợp.
                    </td>
                  </tr>
                ) : (
                  paginated.map((item, idx) => (
                    <tr key={item.id}>
                      <td>{(currentPage - 1) * pageSize + idx + 1}</td>
                      <td>
                        <span className="badge bg-light text-primary border fw-semibold">
                          {item.code}
                        </span>
                      </td>
                      <td className="fw-semibold text-dark">{item.name}</td>
                      <td className="text-muted" style={{ maxWidth: 360 }}>
                        {item.description || '—'}
                      </td>
                      <td>
                        <StatusBadge
                          label={item.status === 'INACTIVE' ? 'Tạm ngưng' : 'Đang hoạt động'}
                          variant={item.status === 'INACTIVE' ? 'warning' : 'success'}
                        />
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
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

      <AdminModal
        open={modalOpen}
        title={editing ? 'Cập nhật chuyên khoa' : 'Thêm chuyên khoa mới'}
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
              form="specialty-form"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo chuyên khoa'}
            </button>
          </>
        }
      >
        <form id="specialty-form" onSubmit={handleSubmit} className="d-flex flex-column gap-3">
          <div>
            <label className="form-label small fw-semibold">
              Mã chuyên khoa <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              required
              maxLength={30}
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="NOI_TONG_QUAT, NHI, DA_LIEU..."
            />
          </div>
          <div>
            <label className="form-label small fw-semibold">
              Tên chuyên khoa <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              required
              maxLength={120}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Nội tổng quát"
            />
          </div>
          <div>
            <label className="form-label small fw-semibold">Mô tả</label>
            <textarea
              className="form-control"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Mô tả phạm vi khám và điều trị..."
            />
          </div>
          <div className="row g-3">
            <div className="col-md-7">
              <label className="form-label small fw-semibold">Icon URL (tùy chọn)</label>
              <input
                type="text"
                className="form-control"
                value={formData.iconUrl}
                onChange={(e) => setFormData({ ...formData, iconUrl: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div className="col-md-5">
              <label className="form-label small fw-semibold">Trạng thái</label>
              <select
                className="form-select"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="ACTIVE">Đang hoạt động</option>
                <option value="INACTIVE">Tạm ngưng</option>
              </select>
            </div>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
