import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FiAward,
  FiEdit2,
  FiEye,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
  FiUserCheck,
  FiUsers,
} from 'react-icons/fi';
import clinicService from '../../../services/clinicService';
import StatCard from '../../../components/shared/StatCard';
import StatusBadge from '../../../components/shared/StatusBadge';
import PaginationBar from '../../../components/shared/PaginationBar';
import AdminModal from '../../../components/shared/AdminModal';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorState from '../../../components/common/ErrorState';
import { formatCurrency } from '../../../utils/formatters';
import {
  showConfirmAlert,
  showErrorAlert,
  showSuccessAlert,
} from '../../../utils/alerts';

const EMPTY_FORM = {
  specialtyId: '',
  fullName: '',
  email: '',
  phone: '',
  qualification: '',
  experienceYears: 0,
  consultationFee: 200000,
  avatarUrl: '',
  bio: '',
  status: 'ACTIVE',
};

export default function DoctorManagement() {
  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [keyword, setKeyword] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [detailDoctor, setDetailDoctor] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [docs, specs] = await Promise.all([
        clinicService.getDoctors(),
        clinicService.getSpecialties(),
      ]);
      setDoctors(Array.isArray(docs) ? docs : []);
      setSpecialties(Array.isArray(specs) ? specs : []);
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách bác sĩ.');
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
    return doctors.filter((doc) => {
      const matchSpec =
        specialtyFilter === 'ALL' || String(doc.specialtyId) === String(specialtyFilter);
      const matchStatus = statusFilter === 'ALL' || doc.status === statusFilter;
      const text = `${doc.fullName || ''} ${doc.email || ''} ${doc.phone || ''} ${doc.specialtyName || ''} ${doc.qualification || ''}`.toLowerCase();
      return matchSpec && matchStatus && (!q || text.includes(q));
    });
  }, [doctors, keyword, specialtyFilter, statusFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const activeCount = useMemo(
    () => doctors.filter((d) => d.status !== 'INACTIVE').length,
    [doctors],
  );

  const openCreate = () => {
    setEditing(null);
    setFormData({
      ...EMPTY_FORM,
      specialtyId: specialties[0]?.id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (doc) => {
    setEditing(doc);
    setFormData({
      specialtyId: doc.specialtyId || '',
      fullName: doc.fullName || '',
      email: doc.email || '',
      phone: doc.phone || '',
      qualification: doc.qualification || '',
      experienceYears: doc.experienceYears ?? 0,
      consultationFee: doc.consultationFee ?? 0,
      avatarUrl: doc.avatarUrl || '',
      bio: doc.bio || '',
      status: doc.status || 'ACTIVE',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        specialtyId: Number(formData.specialtyId),
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || null,
        qualification: formData.qualification.trim() || null,
        experienceYears: Number(formData.experienceYears || 0),
        consultationFee: Number(formData.consultationFee || 0),
        avatarUrl: formData.avatarUrl.trim() || null,
        bio: formData.bio.trim() || null,
        status: formData.status || 'ACTIVE',
      };
      if (editing) {
        await clinicService.updateDoctor(editing.id, payload);
        await showSuccessAlert('Thành công', 'Đã cập nhật thông tin bác sĩ.');
      } else {
        await clinicService.createDoctor(payload);
        await showSuccessAlert('Thành công', 'Đã thêm bác sĩ mới.');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể lưu bác sĩ', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (doc) => {
    const confirmed = await showConfirmAlert({
      title: 'Xóa bác sĩ?',
      text: `Bạn có chắc chắn muốn xóa bác sĩ "${doc.fullName}"?`,
      confirmButtonText: 'Xóa',
    });
    if (!confirmed) return;

    try {
      await clinicService.deleteDoctor(doc.id);
      await showSuccessAlert('Đã xóa', 'Bác sĩ đã được xóa khỏi danh sách.');
      fetchData();
    } catch (err) {
      showErrorAlert('Không thể xóa bác sĩ', err?.message);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiUsers />}
            tone="blue"
            label="Tổng đội ngũ bác sĩ"
            value={doctors.length}
            subText={`${specialties.length} chuyên khoa`}
            subMuted
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiUserCheck />}
            tone="green"
            label="Đang công tác"
            value={activeCount}
            subText="Sẵn sàng nhận lịch khám"
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            icon={<FiAward />}
            tone="purple"
            label="Kinh nghiệm TB"
            value={
              doctors.length > 0
                ? `${Math.round(
                    doctors.reduce((s, d) => s + Number(d.experienceYears || 0), 0) /
                      doctors.length,
                  )} năm`
                : '0 năm'
            }
            subText="Đội ngũ bác sĩ chuyên môn"
            subMuted
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Đang tải danh sách bác sĩ..." />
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
                  placeholder="Tìm tên bác sĩ, email, SĐT..."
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
                style={{ width: 180 }}
                value={specialtyFilter}
                onChange={(e) => {
                  setSpecialtyFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả chuyên khoa</option>
                {specialties.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>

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
                <option value="ACTIVE">Đang công tác</option>
                <option value="INACTIVE">Tạm nghỉ</option>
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
                Thêm bác sĩ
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
                  <th>Học vị / Chức danh</th>
                  <th>Kinh nghiệm</th>
                  <th>Phí khám</th>
                  <th>Trạng thái</th>
                  <th className="text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-muted py-4">
                      Không tìm thấy bác sĩ phù hợp.
                    </td>
                  </tr>
                ) : (
                  paginated.map((doc, idx) => (
                    <tr key={doc.id}>
                      <td>{(currentPage - 1) * pageSize + idx + 1}</td>
                      <td>
                        <div className="fw-semibold text-dark">{doc.fullName}</div>
                        <div className="text-muted small">
                          {doc.email} {doc.phone ? `· ${doc.phone}` : ''}
                        </div>
                      </td>
                      <td>
                        <StatusBadge label={doc.specialtyName || `#${doc.specialtyId}`} variant="primary" />
                      </td>
                      <td>{doc.qualification || '—'}</td>
                      <td>{doc.experienceYears ?? 0} năm</td>
                      <td className="fw-semibold">{formatCurrency(doc.consultationFee)}</td>
                      <td>
                        <StatusBadge
                          label={doc.status === 'INACTIVE' ? 'Tạm nghỉ' : 'Đang công tác'}
                          variant={doc.status === 'INACTIVE' ? 'secondary' : 'success'}
                        />
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            className="admin-action-btn"
                            title="Xem chi tiết"
                            onClick={() => setDetailDoctor(doc)}
                          >
                            <FiEye size={15} />
                          </button>
                          <button
                            type="button"
                            className="admin-action-btn"
                            title="Chỉnh sửa"
                            onClick={() => openEdit(doc)}
                          >
                            <FiEdit2 size={15} />
                          </button>
                          <button
                            type="button"
                            className="admin-action-btn danger"
                            title="Xóa"
                            onClick={() => handleDelete(doc)}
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

      {/* Modal Thêm / Sửa Bác sĩ */}
      <AdminModal
        open={modalOpen}
        title={editing ? 'Cập nhật thông tin bác sĩ' : 'Thêm bác sĩ mới'}
        size="lg"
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
              form="doctor-form"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm bác sĩ'}
            </button>
          </>
        }
      >
        <form id="doctor-form" onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Họ tên bác sĩ <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="BS.CKI Trần Minh Tuấn"
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Chuyên khoa <span className="text-danger">*</span>
              </label>
              <select
                className="form-select"
                required
                value={formData.specialtyId}
                onChange={(e) => setFormData({ ...formData, specialtyId: e.target.value })}
              >
                <option value="">-- Chọn chuyên khoa --</option>
                {specialties.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Email <span className="text-danger">*</span>
              </label>
              <input
                type="email"
                className="form-control"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Số điện thoại</label>
              <input
                type="text"
                className="form-control"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div className="col-md-5">
              <label className="form-label small fw-semibold">Học vị / Chức danh</label>
              <input
                type="text"
                className="form-control"
                value={formData.qualification}
                onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                placeholder="ThS.BS Nội khoa"
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Số năm KN</label>
              <input
                type="number"
                min={0}
                className="form-control"
                value={formData.experienceYears}
                onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">
                Phí khám (VNĐ) <span className="text-danger">*</span>
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                required
                className="form-control"
                value={formData.consultationFee}
                onChange={(e) => setFormData({ ...formData, consultationFee: e.target.value })}
              />
            </div>
            <div className="col-md-8">
              <label className="form-label small fw-semibold">URL ảnh đại diện</label>
              <input
                type="text"
                className="form-control"
                value={formData.avatarUrl}
                onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Trạng thái</label>
              <select
                className="form-select"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="ACTIVE">Đang công tác</option>
                <option value="INACTIVE">Tạm nghỉ</option>
              </select>
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">Giới thiệu chuyên môn</label>
              <textarea
                className="form-control"
                rows={3}
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              />
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Modal Chi tiết Bác sĩ */}
      <AdminModal
        open={Boolean(detailDoctor)}
        title="Hồ sơ bác sĩ"
        onClose={() => setDetailDoctor(null)}
        footer={
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setDetailDoctor(null)}
          >
            Đóng
          </button>
        }
      >
        {detailDoctor && (
          <div className="row g-3 small">
            <div className="col-6">
              <div className="text-muted">Họ tên</div>
              <div className="fw-semibold">{detailDoctor.fullName}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Chuyên khoa</div>
              <div className="fw-semibold">{detailDoctor.specialtyName}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Email</div>
              <div>{detailDoctor.email}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Số điện thoại</div>
              <div>{detailDoctor.phone || '—'}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Học vị</div>
              <div>{detailDoctor.qualification || '—'}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Kinh nghiệm & Phí khám</div>
              <div className="fw-semibold">
                {detailDoctor.experienceYears ?? 0} năm · {formatCurrency(detailDoctor.consultationFee)}
              </div>
            </div>
            <div className="col-12">
              <div className="text-muted">Tiểu sử chuyên môn</div>
              <div>{detailDoctor.bio || 'Chưa cập nhật.'}</div>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
