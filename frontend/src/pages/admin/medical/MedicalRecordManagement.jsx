import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  FiActivity,
  FiCheckCircle,
  FiClipboard,
  FiEdit2,
  FiEye,
  FiFileText,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
  FiXCircle,
} from 'react-icons/fi';
import medicalService from '../../../services/medicalService';
import clinicService from '../../../services/clinicService';
import pharmacyService from '../../../services/pharmacyService';
import StatCard from '../../../components/shared/StatCard';
import StatusBadge from '../../../components/shared/StatusBadge';
import PaginationBar from '../../../components/shared/PaginationBar';
import AdminModal from '../../../components/shared/AdminModal';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorState from '../../../components/common/ErrorState';
import {
  MEDICAL_RECORD_STATUS,
  PRESCRIPTION_STATUS,
} from '../../../utils/constants';
import { formatDateTime } from '../../../utils/formatters';
import {
  showConfirmAlert,
  showErrorAlert,
  showSuccessAlert,
} from '../../../utils/alerts';

const EMPTY_RECORD_FORM = {
  patientId: '',
  doctorId: '',
  appointmentId: '',
  symptoms: '',
  examination: '',
  notes: '',
};

const EMPTY_DIAGNOSIS_FORM = {
  code: '',
  name: '',
  description: '',
};

const EMPTY_MED_ITEM = {
  medicineId: '',
  medicineName: '',
  dosage: '',
  quantity: 1,
  usageInstruction: '',
};

export default function MedicalRecordManagement() {
  const outletContext = useOutletContext() || {};
  const globalSearch = outletContext.globalSearch || '';

  const [records, setRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [medicines, setMedicines] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [keyword, setKeyword] = useState('');
  const [patientFilter, setPatientFilter] = useState('ALL');
  const [doctorFilter, setDoctorFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Create / Edit Medical Record Modal
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [recordForm, setRecordForm] = useState(EMPTY_RECORD_FORM);
  const [submittingRecord, setSubmittingRecord] = useState(false);

  // Detail Modal (Info + Diagnoses + Prescriptions)
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [detailTab, setDetailTab] = useState('info');
  const [detailLoading, setDetailLoading] = useState(false);

  // Diagnosis form inside Detail Modal
  const [diagnosisForm, setDiagnosisForm] = useState(EMPTY_DIAGNOSIS_FORM);
  const [submittingDiagnosis, setSubmittingDiagnosis] = useState(false);

  // Prescription form inside Detail Modal
  const [prescriptionNote, setPrescriptionNote] = useState('');
  const [prescriptionItems, setPrescriptionItems] = useState([{ ...EMPTY_MED_ITEM }]);
  const [submittingPrescription, setSubmittingPrescription] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [recRes, patRes, docRes, apptRes, medRes] = await Promise.allSettled([
        medicalService.getRecords(),
        clinicService.getPatients(),
        clinicService.getDoctors(),
        clinicService.getAppointments(),
        pharmacyService.getMedicines(),
      ]);

      if (recRes.status === 'rejected') {
        throw recRes.reason;
      }

      setRecords(Array.isArray(recRes.value) ? recRes.value : []);
      setPatients(patRes.status === 'fulfilled' && Array.isArray(patRes.value) ? patRes.value : []);
      setDoctors(docRes.status === 'fulfilled' && Array.isArray(docRes.value) ? docRes.value : []);
      setAppointments(
        apptRes.status === 'fulfilled' && Array.isArray(apptRes.value) ? apptRes.value : [],
      );
      setMedicines(medRes.status === 'fulfilled' && Array.isArray(medRes.value) ? medRes.value : []);
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách hồ sơ bệnh án từ Medical Service.');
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
    return records.filter((rec) => {
      const matchPatient =
        patientFilter === 'ALL' || String(rec.patientId) === String(patientFilter);
      const matchDoctor =
        doctorFilter === 'ALL' || String(rec.doctorId) === String(doctorFilter);
      const pName = patientMap[rec.patientId]?.fullName || '';
      const dName = doctorMap[rec.doctorId]?.fullName || '';
      const diagText = (rec.diagnoses || []).map((d) => `${d.code || ''} ${d.name || ''}`).join(' ');
      const haystack = `#${rec.id} ${pName} ${dName} ${rec.symptoms || ''} ${rec.examination || ''} ${rec.notes || ''} ${diagText}`.toLowerCase();
      return matchPatient && matchDoctor && (!effectiveSearch || haystack.includes(effectiveSearch));
    });
  }, [records, patientFilter, doctorFilter, patientMap, doctorMap, effectiveSearch]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const stats = useMemo(() => {
    let totalDiagnoses = 0;
    let totalPrescriptions = 0;
    let pendingPrescriptions = 0;
    records.forEach((rec) => {
      totalDiagnoses += (rec.diagnoses || []).length;
      const pres = rec.prescriptions || [];
      totalPrescriptions += pres.length;
      pendingPrescriptions += pres.filter((p) => p.status === 'PENDING').length;
    });
    return {
      totalRecords: records.length,
      totalDiagnoses,
      totalPrescriptions,
      pendingPrescriptions,
    };
  }, [records]);

  const refreshSelectedRecord = useCallback(async (recordId) => {
    setDetailLoading(true);
    try {
      const [freshRecord, freshDiagnoses, freshPrescriptions] = await Promise.all([
        medicalService.getRecordById(recordId),
        medicalService.getDiagnosesByRecord(recordId),
        medicalService.getPrescriptionsByRecord(recordId),
      ]);
      const merged = {
        ...freshRecord,
        diagnoses: Array.isArray(freshDiagnoses) ? freshDiagnoses : freshRecord.diagnoses || [],
        prescriptions: Array.isArray(freshPrescriptions)
          ? freshPrescriptions
          : freshRecord.prescriptions || [],
      };
      setSelectedRecord(merged);
      setRecords((prev) => prev.map((r) => (r.id === recordId ? merged : r)));
    } catch (err) {
      showErrorAlert('Không thể tải chi tiết hồ sơ', err?.message);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const openDetailModal = (rec, tab = 'info') => {
    setSelectedRecord(rec);
    setDetailTab(tab);
    setDiagnosisForm(EMPTY_DIAGNOSIS_FORM);
    setPrescriptionNote('');
    setPrescriptionItems([{ ...EMPTY_MED_ITEM }]);
    refreshSelectedRecord(rec.id);
  };

  const openCreateModal = () => {
    setEditingRecord(null);
    setRecordForm({
      ...EMPTY_RECORD_FORM,
      patientId: patients[0]?.id || '',
      doctorId: doctors[0]?.id || '',
    });
    setRecordModalOpen(true);
  };

  const openEditModal = (rec) => {
    setEditingRecord(rec);
    setRecordForm({
      patientId: rec.patientId || '',
      doctorId: rec.doctorId || '',
      appointmentId: rec.appointmentId || '',
      symptoms: rec.symptoms || '',
      examination: rec.examination || '',
      notes: rec.notes || '',
    });
    setRecordModalOpen(true);
  };

  const handleAppointmentPick = (apptId) => {
    const appt = appointments.find((a) => String(a.id) === String(apptId));
    if (appt) {
      setRecordForm((prev) => ({
        ...prev,
        appointmentId: apptId,
        patientId: appt.patientId || prev.patientId,
        doctorId: appt.doctorId || prev.doctorId,
        symptoms: prev.symptoms || appt.reason || '',
      }));
    } else {
      setRecordForm((prev) => ({ ...prev, appointmentId: apptId }));
    }
  };

  const handleRecordSubmit = async (e) => {
    e.preventDefault();
    setSubmittingRecord(true);
    try {
      const payload = {
        patientId: Number(recordForm.patientId),
        doctorId: Number(recordForm.doctorId),
        appointmentId: recordForm.appointmentId ? Number(recordForm.appointmentId) : null,
        symptoms: recordForm.symptoms.trim() || null,
        examination: recordForm.examination.trim() || null,
        notes: recordForm.notes.trim() || null,
      };

      if (editingRecord) {
        await medicalService.updateRecord(editingRecord.id, payload);
        await showSuccessAlert('Thành công', 'Đã cập nhật hồ sơ bệnh án.');
      } else {
        await medicalService.createRecord(payload);
        await showSuccessAlert('Thành công', 'Đã tạo hồ sơ bệnh án mới.');
      }
      setRecordModalOpen(false);
      fetchData();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể lưu hồ sơ bệnh án', msg);
    } finally {
      setSubmittingRecord(false);
    }
  };

  const handleDeleteRecord = async (rec) => {
    const ok = await showConfirmAlert({
      title: 'Xóa hồ sơ bệnh án?',
      text: `Xóa hồ sơ bệnh án #${rec.id} cùng toàn bộ chẩn đoán và đơn thuốc đi kèm?`,
      confirmButtonText: 'Xóa hồ sơ',
    });
    if (!ok) return;

    try {
      await medicalService.deleteRecord(rec.id);
      await showSuccessAlert('Đã xóa', `Hồ sơ bệnh án #${rec.id} đã được xóa.`);
      fetchData();
    } catch (err) {
      showErrorAlert('Không thể xóa hồ sơ', err?.message);
    }
  };

  const handleAddDiagnosis = async (e) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setSubmittingDiagnosis(true);
    try {
      await medicalService.createDiagnosis(selectedRecord.id, {
        code: diagnosisForm.code.trim() || null,
        name: diagnosisForm.name.trim(),
        description: diagnosisForm.description.trim() || null,
      });
      setDiagnosisForm(EMPTY_DIAGNOSIS_FORM);
      await showSuccessAlert('Thành công', 'Đã thêm chẩn đoán vào hồ sơ.');
      refreshSelectedRecord(selectedRecord.id);
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể thêm chẩn đoán', msg);
    } finally {
      setSubmittingDiagnosis(false);
    }
  };

  const handlePrescriptionItemChange = (index, field, value) => {
    setPrescriptionItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        if (field === 'medicineId') {
          const found = medicines.find((m) => String(m.id) === String(value));
          return {
            ...item,
            medicineId: value,
            medicineName: found ? found.medicineName : item.medicineName,
          };
        }
        return { ...item, [field]: value };
      }),
    );
  };

  const handleAddPrescriptionItem = () => {
    setPrescriptionItems((prev) => [...prev, { ...EMPTY_MED_ITEM }]);
  };

  const handleRemovePrescriptionItem = (index) => {
    setPrescriptionItems((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  };

  const handleCreatePrescription = async (e) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setSubmittingPrescription(true);
    try {
      const details = prescriptionItems
        .filter((it) => it.medicineId)
        .map((it) => ({
          medicineId: Number(it.medicineId),
          medicineName: it.medicineName.trim() || null,
          dosage: it.dosage.trim() || null,
          quantity: Number(it.quantity || 1),
          usageInstruction: it.usageInstruction.trim() || null,
        }));

      if (details.length === 0) {
        showErrorAlert('Thiếu thông tin thuốc', 'Vui lòng chọn hoặc nhập ít nhất 1 loại thuốc.');
        setSubmittingPrescription(false);
        return;
      }

      await medicalService.createPrescription({
        medicalRecordId: selectedRecord.id,
        note: prescriptionNote.trim() || null,
        details,
      });
      setPrescriptionNote('');
      setPrescriptionItems([{ ...EMPTY_MED_ITEM }]);
      await showSuccessAlert('Thành công', 'Đã kê đơn thuốc mới cho bệnh nhân.');
      refreshSelectedRecord(selectedRecord.id);
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể kê đơn thuốc', msg);
    } finally {
      setSubmittingPrescription(false);
    }
  };

  const handleUpdatePrescriptionStatus = async (prescriptionId, newStatus) => {
    const label = PRESCRIPTION_STATUS[newStatus]?.label || newStatus;
    const ok = await showConfirmAlert({
      title: 'Cập nhật trạng thái đơn thuốc?',
      text: `Chuyển đơn thuốc #${prescriptionId} sang trạng thái "${label}"?`,
      confirmButtonText: 'Cập nhật',
      icon: 'question',
    });
    if (!ok) return;

    try {
      await medicalService.updatePrescriptionStatus(prescriptionId, newStatus);
      await showSuccessAlert('Thành công', `Đã chuyển trạng thái đơn thuốc #${prescriptionId}.`);
      if (selectedRecord) {
        refreshSelectedRecord(selectedRecord.id);
      }
    } catch (err) {
      showErrorAlert('Không thể cập nhật trạng thái đơn thuốc', err?.message);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {/* KPI CARDS */}
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiClipboard />}
            tone="blue"
            label="Tổng hồ sơ bệnh án"
            value={stats.totalRecords}
            subText="Medical Service"
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiActivity />}
            tone="purple"
            label="Tổng chẩn đoán"
            value={stats.totalDiagnoses}
            subText="Ghi nhận lâm sàng"
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiFileText />}
            tone="green"
            label="Đơn thuốc đã kê"
            value={stats.totalPrescriptions}
            subText="Liên thông Kho dược"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCheckCircle />}
            tone="amber"
            label="Đơn chờ cấp phát"
            value={stats.pendingPrescriptions}
            subText="Trạng thái PENDING"
            subMuted={stats.pendingPrescriptions === 0}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Đang tải hồ sơ bệnh án từ Medical Service..." />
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
                  placeholder="Tìm hồ sơ, triệu chứng, chẩn đoán..."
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
                style={{ width: 185 }}
                value={patientFilter}
                onChange={(e) => {
                  setPatientFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả bệnh nhân</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} (#{p.id})
                  </option>
                ))}
              </select>

              <select
                className="form-select form-select-sm"
                style={{ width: 185 }}
                value={doctorFilter}
                onChange={(e) => {
                  setDoctorFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả bác sĩ</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName}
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
                onClick={openCreateModal}
              >
                <FiPlus size={15} />
                Tạo hồ sơ bệnh án
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table admin-table">
              <thead>
                <tr>
                  <th>Mã HS</th>
                  <th>Bệnh nhân</th>
                  <th>Bác sĩ phụ trách</th>
                  <th>Triệu chứng & Khám</th>
                  <th>Chẩn đoán / Đơn thuốc</th>
                  <th>Trạng thái</th>
                  <th className="text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-muted py-4">
                      Chưa có hồ sơ bệnh án nào phù hợp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  paginated.map((rec) => {
                    const pat = patientMap[rec.patientId];
                    const doc = doctorMap[rec.doctorId];
                    const st = MEDICAL_RECORD_STATUS[rec.status] || {
                      label: rec.status || 'Đang khám',
                      badge: 'primary',
                    };
                    const diagCount = (rec.diagnoses || []).length;
                    const presCount = (rec.prescriptions || []).length;

                    return (
                      <tr key={rec.id}>
                        <td>
                          <div className="fw-semibold text-dark">HS #{rec.id}</div>
                          {rec.appointmentId && (
                            <div className="text-muted small">Lịch #{rec.appointmentId}</div>
                          )}
                        </td>
                        <td>
                          <div className="fw-semibold text-dark">
                            {pat ? pat.fullName : `BN #${rec.patientId}`}
                          </div>
                          <div className="text-muted small">{pat?.phone || `ID: ${rec.patientId}`}</div>
                        </td>
                        <td>
                          <div className="fw-medium">
                            {doc ? doc.fullName : `BS #${rec.doctorId}`}
                          </div>
                          <div className="text-muted small">{doc?.specialtyName || `ID: ${rec.doctorId}`}</div>
                        </td>
                        <td style={{ maxWidth: 260 }}>
                          <div className="text-truncate fw-medium">
                            {rec.symptoms || 'Chưa ghi nhận triệu chứng'}
                          </div>
                          <div className="text-muted small text-truncate">
                            {rec.examination || 'Chưa ghi nhận kết quả khám'}
                          </div>
                        </td>
                        <td>
                          <div className="d-flex flex-wrap gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary py-0 px-2"
                              style={{ fontSize: 12 }}
                              onClick={() => openDetailModal(rec, 'diagnoses')}
                            >
                              {diagCount} chẩn đoán
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-success py-0 px-2"
                              style={{ fontSize: 12 }}
                              onClick={() => openDetailModal(rec, 'prescriptions')}
                            >
                              {presCount} đơn thuốc
                            </button>
                          </div>
                        </td>
                        <td>
                          <StatusBadge label={st.label} variant={st.badge} />
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="admin-action-btn"
                              title="Khám, chẩn đoán & kê đơn"
                              onClick={() => openDetailModal(rec, 'info')}
                            >
                              <FiEye size={15} />
                            </button>
                            <button
                              type="button"
                              className="admin-action-btn"
                              title="Chỉnh sửa hồ sơ"
                              onClick={() => openEditModal(rec)}
                            >
                              <FiEdit2 size={15} />
                            </button>
                            <button
                              type="button"
                              className="admin-action-btn danger"
                              title="Xóa hồ sơ"
                              onClick={() => handleDeleteRecord(rec)}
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

      {/* Modal Tạo / Sửa Hồ sơ bệnh án */}
      <AdminModal
        open={recordModalOpen}
        title={editingRecord ? `Cập nhật hồ sơ bệnh án #${editingRecord.id}` : 'Tạo hồ sơ bệnh án mới'}
        size="lg"
        onClose={() => setRecordModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light border btn-sm"
              onClick={() => setRecordModalOpen(false)}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="medical-record-form"
              className="btn btn-primary btn-sm"
              disabled={submittingRecord}
            >
              {submittingRecord ? 'Đang lưu...' : editingRecord ? 'Lưu thay đổi' : 'Tạo hồ sơ'}
            </button>
          </>
        }
      >
        <form id="medical-record-form" onSubmit={handleRecordSubmit}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label small fw-semibold">Liên kết lịch khám (tùy chọn)</label>
              <select
                className="form-select"
                value={recordForm.appointmentId}
                onChange={(e) => handleAppointmentPick(e.target.value)}
              >
                <option value="">-- Không gắn lịch khám / Nhập thủ công --</option>
                {appointments.map((a) => (
                  <option key={a.id} value={a.id}>
                    Lịch #{a.id} · {a.patientName || `BN #${a.patientId}`} —{' '}
                    {a.doctorName || `BS #${a.doctorId}`} ({a.appointmentDate})
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Bệnh nhân <span className="text-danger">*</span>
              </label>
              {patients.length > 0 ? (
                <select
                  className="form-select"
                  required
                  value={recordForm.patientId}
                  onChange={(e) => setRecordForm({ ...recordForm, patientId: e.target.value })}
                >
                  <option value="">-- Chọn bệnh nhân --</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} — {p.phone || `#${p.id}`}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  min={1}
                  className="form-control"
                  required
                  placeholder="Nhập Patient ID"
                  value={recordForm.patientId}
                  onChange={(e) => setRecordForm({ ...recordForm, patientId: e.target.value })}
                />
              )}
            </div>

            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Bác sĩ phụ trách <span className="text-danger">*</span>
              </label>
              {doctors.length > 0 ? (
                <select
                  className="form-select"
                  required
                  value={recordForm.doctorId}
                  onChange={(e) => setRecordForm({ ...recordForm, doctorId: e.target.value })}
                >
                  <option value="">-- Chọn bác sĩ --</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} ({d.specialtyName || `#${d.id}`})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  min={1}
                  className="form-control"
                  required
                  placeholder="Nhập Doctor ID"
                  value={recordForm.doctorId}
                  onChange={(e) => setRecordForm({ ...recordForm, doctorId: e.target.value })}
                />
              )}
            </div>

            <div className="col-12">
              <label className="form-label small fw-semibold">Triệu chứng ban đầu</label>
              <textarea
                className="form-control"
                rows={2}
                placeholder="Ví dụ: Đau đầu kéo dài, sốt nhẹ 38°C..."
                value={recordForm.symptoms}
                onChange={(e) => setRecordForm({ ...recordForm, symptoms: e.target.value })}
              />
            </div>

            <div className="col-12">
              <label className="form-label small fw-semibold">Kết quả khám lâm sàng</label>
              <textarea
                className="form-control"
                rows={2}
                placeholder="Huyết áp, nhịp tim, phổi trong, họng đỏ..."
                value={recordForm.examination}
                onChange={(e) => setRecordForm({ ...recordForm, examination: e.target.value })}
              />
            </div>

            <div className="col-12">
              <label className="form-label small fw-semibold">Ghi chú & Dặn dò</label>
              <textarea
                className="form-control"
                rows={2}
                placeholder="Hẹn tái khám sau 7 ngày, nghỉ ngơi..."
                value={recordForm.notes}
                onChange={(e) => setRecordForm({ ...recordForm, notes: e.target.value })}
              />
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Modal Chi tiết Hồ sơ: Thông tin / Chẩn đoán / Đơn thuốc */}
      <AdminModal
        open={Boolean(selectedRecord)}
        title={
          selectedRecord
            ? `Hồ sơ bệnh án #${selectedRecord.id} — ${
                patientMap[selectedRecord.patientId]?.fullName || `BN #${selectedRecord.patientId}`
              }`
            : 'Chi tiết hồ sơ bệnh án'
        }
        size="xl"
        onClose={() => setSelectedRecord(null)}
        footer={
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setSelectedRecord(null)}
          >
            Đóng
          </button>
        }
      >
        {selectedRecord && (
          <div className="d-flex flex-column gap-3">
            <div className="admin-tabs">
              <button
                type="button"
                className={`admin-tab-btn ${detailTab === 'info' ? 'active' : ''}`}
                onClick={() => setDetailTab('info')}
              >
                Thông tin khám
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${detailTab === 'diagnoses' ? 'active' : ''}`}
                onClick={() => setDetailTab('diagnoses')}
              >
                Chẩn đoán ({(selectedRecord.diagnoses || []).length})
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${detailTab === 'prescriptions' ? 'active' : ''}`}
                onClick={() => setDetailTab('prescriptions')}
              >
                Đơn thuốc ({(selectedRecord.prescriptions || []).length})
              </button>
            </div>

            {detailLoading && (
              <div className="small text-primary">Đang đồng bộ dữ liệu từ Medical Service...</div>
            )}

            {/* TAB 1: THÔNG TIN KHÁM */}
            {detailTab === 'info' && (
              <div className="row g-3 small">
                <div className="col-md-4">
                  <div className="text-muted">Bệnh nhân</div>
                  <div className="fw-semibold">
                    {patientMap[selectedRecord.patientId]?.fullName ||
                      `BN #${selectedRecord.patientId}`}
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="text-muted">Bác sĩ</div>
                  <div className="fw-semibold">
                    {doctorMap[selectedRecord.doctorId]?.fullName ||
                      `BS #${selectedRecord.doctorId}`}
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="text-muted">Mã lịch khám / Thời gian tạo</div>
                  <div className="fw-semibold">
                    {selectedRecord.appointmentId ? `Lịch #${selectedRecord.appointmentId}` : '—'} ·{' '}
                    {formatDateTime(selectedRecord.createdAt)}
                  </div>
                </div>
                <div className="col-12">
                  <div className="text-muted">Triệu chứng</div>
                  <div className="p-2 bg-light rounded border mt-1">
                    {selectedRecord.symptoms || 'Chưa có ghi nhận.'}
                  </div>
                </div>
                <div className="col-12">
                  <div className="text-muted">Kết quả khám lâm sàng</div>
                  <div className="p-2 bg-light rounded border mt-1">
                    {selectedRecord.examination || 'Chưa có ghi nhận.'}
                  </div>
                </div>
                <div className="col-12">
                  <div className="text-muted">Ghi chú & Dặn dò</div>
                  <div className="p-2 bg-light rounded border mt-1">
                    {selectedRecord.notes || 'Không có ghi chú.'}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: CHẨN ĐOÁN */}
            {detailTab === 'diagnoses' && (
              <div className="d-flex flex-column gap-3">
                <form
                  onSubmit={handleAddDiagnosis}
                  className="p-3 bg-light rounded-3 border"
                >
                  <div className="fw-semibold small mb-2 text-dark">Thêm chẩn đoán mới</div>
                  <div className="row g-2">
                    <div className="col-md-3">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Mã ICD-10 (VD: R51)"
                        value={diagnosisForm.code}
                        onChange={(e) =>
                          setDiagnosisForm({ ...diagnosisForm, code: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-md-4">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        required
                        placeholder="Tên chẩn đoán *"
                        value={diagnosisForm.name}
                        onChange={(e) =>
                          setDiagnosisForm({ ...diagnosisForm, name: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-md-5">
                      <div className="d-flex gap-2">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Mô tả chi tiết"
                          value={diagnosisForm.description}
                          onChange={(e) =>
                            setDiagnosisForm({ ...diagnosisForm, description: e.target.value })
                          }
                        />
                        <button
                          type="submit"
                          className="btn btn-primary btn-sm flex-shrink-0"
                          disabled={submittingDiagnosis}
                        >
                          {submittingDiagnosis ? 'Đang thêm...' : 'Thêm'}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>

                {(selectedRecord.diagnoses || []).length === 0 ? (
                  <div className="text-center text-muted small py-3">
                    Hồ sơ chưa có chẩn đoán nào.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table admin-table border">
                      <thead>
                        <tr>
                          <th>Mã ICD</th>
                          <th>Tên chẩn đoán</th>
                          <th>Mô tả</th>
                          <th>Thời gian ghi nhận</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selectedRecord.diagnoses || []).map((diag) => (
                          <tr key={diag.id}>
                            <td className="fw-semibold text-primary">{diag.code || '—'}</td>
                            <td className="fw-semibold text-dark">{diag.name}</td>
                            <td>{diag.description || '—'}</td>
                            <td className="small text-muted">{formatDateTime(diag.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: ĐƠN THUỐC */}
            {detailTab === 'prescriptions' && (
              <div className="d-flex flex-column gap-3">
                <form
                  onSubmit={handleCreatePrescription}
                  className="p-3 bg-light rounded-3 border"
                >
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <div className="fw-semibold small text-dark">Kê đơn thuốc mới</div>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm py-0 px-2"
                      onClick={handleAddPrescriptionItem}
                    >
                      <FiPlus size={13} className="me-1" />
                      Thêm dòng thuốc
                    </button>
                  </div>

                  <div className="d-flex flex-column gap-2 mb-2">
                    {prescriptionItems.map((item, idx) => (
                      <div key={idx} className="row g-2 align-items-center">
                        <div className="col-md-3">
                          {medicines.length > 0 ? (
                            <select
                              className="form-select form-select-sm"
                              required
                              value={item.medicineId}
                              onChange={(e) =>
                                handlePrescriptionItemChange(idx, 'medicineId', e.target.value)
                              }
                            >
                              <option value="">-- Chọn thuốc --</option>
                              {medicines.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.medicineName} (Tồn: {m.totalStock ?? 0})
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="number"
                              min={1}
                              className="form-control form-control-sm"
                              required
                              placeholder="Medicine ID *"
                              value={item.medicineId}
                              onChange={(e) =>
                                handlePrescriptionItemChange(idx, 'medicineId', e.target.value)
                              }
                            />
                          )}
                        </div>
                        <div className="col-md-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Tên thuốc"
                            value={item.medicineName}
                            onChange={(e) =>
                              handlePrescriptionItemChange(idx, 'medicineName', e.target.value)
                            }
                          />
                        </div>
                        <div className="col-md-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Liều lượng (500mg)"
                            value={item.dosage}
                            onChange={(e) =>
                              handlePrescriptionItemChange(idx, 'dosage', e.target.value)
                            }
                          />
                        </div>
                        <div className="col-md-1">
                          <input
                            type="number"
                            min={1}
                            required
                            className="form-control form-control-sm"
                            placeholder="SL"
                            value={item.quantity}
                            onChange={(e) =>
                              handlePrescriptionItemChange(idx, 'quantity', e.target.value)
                            }
                          />
                        </div>
                        <div className="col-md-3">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Cách dùng (Ngày 2 lần sau ăn)"
                            value={item.usageInstruction}
                            onChange={(e) =>
                              handlePrescriptionItemChange(idx, 'usageInstruction', e.target.value)
                            }
                          />
                        </div>
                        <div className="col-md-1 text-end">
                          <button
                            type="button"
                            className="admin-action-btn danger"
                            title="Xóa dòng"
                            disabled={prescriptionItems.length <= 1}
                            onClick={() => handleRemovePrescriptionItem(idx)}
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="d-flex flex-wrap gap-2 align-items-center">
                    <input
                      type="text"
                      className="form-control form-control-sm flex-grow-1"
                      placeholder="Ghi chú đơn thuốc (tùy chọn)..."
                      value={prescriptionNote}
                      onChange={(e) => setPrescriptionNote(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={submittingPrescription}
                    >
                      {submittingPrescription ? 'Đang kê đơn...' : 'Lưu đơn thuốc'}
                    </button>
                  </div>
                </form>

                {(selectedRecord.prescriptions || []).length === 0 ? (
                  <div className="text-center text-muted small py-3">
                    Hồ sơ chưa có đơn thuốc nào.
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {(selectedRecord.prescriptions || []).map((pres) => {
                      const pst = PRESCRIPTION_STATUS[pres.status] || {
                        label: pres.status,
                        badge: 'secondary',
                      };
                      return (
                        <div key={pres.id} className="border rounded-3 p-3">
                          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                            <div className="d-flex align-items-center gap-2">
                              <span className="fw-bold text-dark">Đơn thuốc #{pres.id}</span>
                              <StatusBadge label={pst.label} variant={pst.badge} />
                              <span className="text-muted small">
                                {formatDateTime(pres.prescribedAt)}
                              </span>
                            </div>
                            <div className="d-flex align-items-center gap-1">
                              {pres.status === 'PENDING' && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-outline-success btn-sm py-0 px-2"
                                    style={{ fontSize: 12 }}
                                    onClick={() =>
                                      handleUpdatePrescriptionStatus(pres.id, 'DISPENSED')
                                    }
                                  >
                                    <FiCheckCircle className="me-1" />
                                    Đánh dấu đã cấp phát
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger btn-sm py-0 px-2"
                                    style={{ fontSize: 12 }}
                                    onClick={() =>
                                      handleUpdatePrescriptionStatus(pres.id, 'CANCELLED')
                                    }
                                  >
                                    <FiXCircle className="me-1" />
                                    Hủy đơn
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                          {pres.note && (
                            <div className="small text-muted mb-2">Ghi chú: {pres.note}</div>
                          )}
                          <div className="table-responsive">
                            <table className="table table-sm mb-0 small">
                              <thead className="table-light">
                                <tr>
                                  <th>Thuốc</th>
                                  <th>Liều lượng</th>
                                  <th>Số lượng</th>
                                  <th>Hướng dẫn sử dụng</th>
                                </tr>
                              </thead>
                              <tbody>
                                {(pres.details || []).map((dt) => (
                                  <tr key={dt.id}>
                                    <td className="fw-medium">
                                      {dt.medicineName || `Thuốc #${dt.medicineId}`}
                                    </td>
                                    <td>{dt.dosage || '—'}</td>
                                    <td className="fw-semibold">{dt.quantity}</td>
                                    <td>{dt.usageInstruction || '—'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </AdminModal>
    </div>
  );
}
