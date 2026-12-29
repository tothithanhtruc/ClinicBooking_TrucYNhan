import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  FiAlertTriangle,
  FiBox,
  FiCheckCircle,
  FiEdit2,
  FiPackage,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiSend,
  FiSlash,
  FiTrash2,
  FiUpload,
} from 'react-icons/fi';
import pharmacyService from '../../../services/pharmacyService';
import medicalService from '../../../services/medicalService';
import StatCard from '../../../components/shared/StatCard';
import StatusBadge from '../../../components/shared/StatusBadge';
import PaginationBar from '../../../components/shared/PaginationBar';
import AdminModal from '../../../components/shared/AdminModal';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorState from '../../../components/common/ErrorState';
import { MEDICINE_STATUS } from '../../../utils/constants';
import { formatCurrency, formatDate, formatDateTime } from '../../../utils/formatters';
import {
  showConfirmAlert,
  showErrorAlert,
  showSuccessAlert,
} from '../../../utils/alerts';

const EMPTY_MEDICINE_FORM = {
  medicineCode: '',
  medicineName: '',
  unit: 'Viên',
  manufacturer: '',
  price: 0,
  expiryDate: '',
  description: '',
  status: 'ACTIVE',
};

const EMPTY_INVENTORY_FORM = {
  medicineId: '',
  quantity: 100,
  minimumQuantity: 10,
};

export default function PharmacyManagement() {
  const outletContext = useOutletContext() || {};
  const globalSearch = outletContext.globalSearch || '';

  const [activeTab, setActiveTab] = useState('medicines');
  const [medicines, setMedicines] = useState([]);
  const [inventories, setInventories] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [dispenseRecords, setDispenseRecords] = useState([]);
  const [pendingPrescriptions, setPendingPrescriptions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & Pagination
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [prescriptionFilter, setPrescriptionFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Medicine Modal
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  const [medForm, setMedForm] = useState(EMPTY_MEDICINE_FORM);
  const [submittingMed, setSubmittingMed] = useState(false);

  // Inventory Modal (import or edit)
  const [invModalOpen, setInvModalOpen] = useState(false);
  const [editingInv, setEditingInv] = useState(null);
  const [invForm, setInvForm] = useState(EMPTY_INVENTORY_FORM);
  const [submittingInv, setSubmittingInv] = useState(false);

  // Auto Dispense by Prescription Modal
  const [autoDispenseOpen, setAutoDispenseOpen] = useState(false);
  const [autoPrescriptionId, setAutoPrescriptionId] = useState('');
  const [submittingAutoDispense, setSubmittingAutoDispense] = useState(false);

  // Manual Dispense Modal
  const [manualDispenseOpen, setManualDispenseOpen] = useState(false);
  const [manualPrescriptionId, setManualPrescriptionId] = useState('');
  const [manualItems, setManualItems] = useState([{ medicineId: '', quantity: 1 }]);
  const [submittingManualDispense, setSubmittingManualDispense] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [medRes, invRes, lowRes, dispRes, recRes] = await Promise.allSettled([
        pharmacyService.getMedicines(),
        pharmacyService.getAllInventories(),
        pharmacyService.getLowStockInventories(),
        pharmacyService.getAllDispenseRecords(),
        medicalService.getRecords(),
      ]);

      if (medRes.status === 'rejected' && invRes.status === 'rejected') {
        throw medRes.reason;
      }

      setMedicines(medRes.status === 'fulfilled' && Array.isArray(medRes.value) ? medRes.value : []);
      setInventories(
        invRes.status === 'fulfilled' && Array.isArray(invRes.value) ? invRes.value : [],
      );
      setLowStock(lowRes.status === 'fulfilled' && Array.isArray(lowRes.value) ? lowRes.value : []);
      setDispenseRecords(
        dispRes.status === 'fulfilled' && Array.isArray(dispRes.value) ? dispRes.value : [],
      );

      if (recRes.status === 'fulfilled' && Array.isArray(recRes.value)) {
        const pending = [];
        recRes.value.forEach((rec) => {
          (rec.prescriptions || []).forEach((p) => {
            if (p.status === 'PENDING') {
              pending.push({
                ...p,
                recordId: rec.id,
                patientId: rec.patientId,
              });
            }
          });
        });
        setPendingPrescriptions(pending);
      } else {
        setPendingPrescriptions([]);
      }
    } catch (err) {
      setError(err?.message || 'Không thể tải dữ liệu từ Pharmacy Service.');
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

  const effectiveSearch = (keyword || globalSearch).trim().toLowerCase();

  const filteredRows = useMemo(() => {
    if (activeTab === 'medicines') {
      return medicines.filter((m) => {
        const matchStatus = statusFilter === 'ALL' || m.status === statusFilter;
        const text = `${m.medicineCode || ''} ${m.medicineName || ''} ${m.manufacturer || ''} ${m.unit || ''}`.toLowerCase();
        return matchStatus && (!effectiveSearch || text.includes(effectiveSearch));
      });
    }
    if (activeTab === 'inventory') {
      const source = onlyLowStock ? lowStock : inventories;
      return source.filter((inv) => {
        const text = `${inv.medicineCode || ''} ${inv.medicineName || ''} ${inv.unit || ''}`.toLowerCase();
        return !effectiveSearch || text.includes(effectiveSearch);
      });
    }
    return dispenseRecords.filter((d) => {
      const matchPres =
        !prescriptionFilter.trim() ||
        String(d.prescriptionId) === prescriptionFilter.trim();
      const text = `${d.prescriptionId || ''} ${d.medicineCode || ''} ${d.medicineName || ''} ${d.status || ''}`.toLowerCase();
      return matchPres && (!effectiveSearch || text.includes(effectiveSearch));
    });
  }, [
    activeTab,
    medicines,
    inventories,
    lowStock,
    dispenseRecords,
    statusFilter,
    onlyLowStock,
    prescriptionFilter,
    effectiveSearch,
  ]);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage, pageSize]);

  const totalDispenseValue = useMemo(
    () => dispenseRecords.reduce((sum, d) => sum + Number(d.totalPrice || 0), 0),
    [dispenseRecords],
  );

  const handleTabSwitch = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    setStatusFilter('ALL');
  };

  // ===== MEDICINE HANDLERS =====
  const openCreateMedicine = () => {
    setEditingMed(null);
    setMedForm(EMPTY_MEDICINE_FORM);
    setMedModalOpen(true);
  };

  const openEditMedicine = (med) => {
    setEditingMed(med);
    setMedForm({
      medicineCode: med.medicineCode || '',
      medicineName: med.medicineName || '',
      unit: med.unit || 'Viên',
      manufacturer: med.manufacturer || '',
      price: med.price ?? 0,
      expiryDate: med.expiryDate || '',
      description: med.description || '',
      status: med.status || 'ACTIVE',
    });
    setMedModalOpen(true);
  };

  const handleMedicineSubmit = async (e) => {
    e.preventDefault();
    setSubmittingMed(true);
    try {
      const payload = {
        medicineCode: medForm.medicineCode.trim().toUpperCase(),
        medicineName: medForm.medicineName.trim(),
        unit: medForm.unit.trim(),
        manufacturer: medForm.manufacturer.trim() || null,
        price: Number(medForm.price || 0),
        expiryDate: medForm.expiryDate || null,
        description: medForm.description.trim() || null,
        status: medForm.status || 'ACTIVE',
      };
      if (editingMed) {
        await pharmacyService.updateMedicine(editingMed.id, payload);
        await showSuccessAlert('Thành công', 'Đã cập nhật thông tin thuốc.');
      } else {
        await pharmacyService.createMedicine(payload);
        await showSuccessAlert('Thành công', 'Đã thêm thuốc mới vào danh mục.');
      }
      setMedModalOpen(false);
      fetchData();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể lưu thông tin thuốc', msg);
    } finally {
      setSubmittingMed(false);
    }
  };

  const handleDeactivateMedicine = async (med) => {
    const ok = await showConfirmAlert({
      title: 'Ngừng kinh doanh thuốc?',
      text: `Chuyển thuốc "${med.medicineName}" (${med.medicineCode}) sang trạng thái ngừng kinh doanh?`,
      confirmButtonText: 'Ngừng kinh doanh',
    });
    if (!ok) return;

    try {
      await pharmacyService.deactivateMedicine(med.id);
      await showSuccessAlert('Thành công', 'Đã ngừng kinh doanh thuốc.');
      fetchData();
    } catch (err) {
      showErrorAlert('Không thể cập nhật trạng thái thuốc', err?.message);
    }
  };

  // ===== INVENTORY HANDLERS =====
  const openImportStock = (medicineId = '') => {
    setEditingInv(null);
    setInvForm({
      medicineId: medicineId || medicines[0]?.id || '',
      quantity: 50,
      minimumQuantity: 10,
    });
    setInvModalOpen(true);
  };

  const openEditInventory = (inv) => {
    setEditingInv(inv);
    setInvForm({
      medicineId: inv.medicineId,
      quantity: inv.quantity ?? 0,
      minimumQuantity: inv.minimumQuantity ?? 10,
    });
    setInvModalOpen(true);
  };

  const handleInventorySubmit = async (e) => {
    e.preventDefault();
    setSubmittingInv(true);
    try {
      const payload = {
        medicineId: Number(invForm.medicineId),
        quantity: Number(invForm.quantity),
        minimumQuantity: Number(invForm.minimumQuantity ?? 10),
      };
      if (editingInv) {
        await pharmacyService.updateInventory(editingInv.id, payload);
        await showSuccessAlert('Thành công', 'Đã cập nhật số lượng tồn kho.');
      } else {
        await pharmacyService.importStock(payload);
        await showSuccessAlert('Thành công', 'Đã nhập kho thuốc thành công.');
      }
      setInvModalOpen(false);
      fetchData();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể cập nhật kho thuốc', msg);
    } finally {
      setSubmittingInv(false);
    }
  };

  // ===== DISPENSE HANDLERS =====
  const handleAutoDispenseSubmit = async (e) => {
    e.preventDefault();
    if (!autoPrescriptionId) return;
    setSubmittingAutoDispense(true);
    try {
      const res = await pharmacyService.dispenseByPrescription(Number(autoPrescriptionId));
      await showSuccessAlert(
        'Cấp phát thành công',
        `Đã xuất kho ${Array.isArray(res) ? res.length : 0} hạng mục thuốc theo đơn #${autoPrescriptionId} và đồng bộ trạng thái DISPENSED.`,
      );
      setAutoDispenseOpen(false);
      setAutoPrescriptionId('');
      fetchData();
    } catch (err) {
      showErrorAlert('Không thể cấp phát theo đơn thuốc', err?.message);
    } finally {
      setSubmittingAutoDispense(false);
    }
  };

  const handleManualDispenseSubmit = async (e) => {
    e.preventDefault();
    setSubmittingManualDispense(true);
    try {
      const items = manualItems
        .filter((it) => it.medicineId && Number(it.quantity) > 0)
        .map((it) => ({
          medicineId: Number(it.medicineId),
          quantity: Number(it.quantity),
        }));
      if (items.length === 0) {
        showErrorAlert('Thiếu danh sách thuốc', 'Vui lòng chọn ít nhất một thuốc cần xuất.');
        setSubmittingManualDispense(false);
        return;
      }

      await pharmacyService.dispenseManual({
        prescriptionId: Number(manualPrescriptionId),
        items,
      });
      await showSuccessAlert('Thành công', 'Đã xuất thuốc thủ công và trừ tồn kho.');
      setManualDispenseOpen(false);
      setManualPrescriptionId('');
      setManualItems([{ medicineId: '', quantity: 1 }]);
      fetchData();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể xuất thuốc', msg);
    } finally {
      setSubmittingManualDispense(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {/* KPI CARDS */}
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiPackage />}
            tone="blue"
            label="Danh mục thuốc"
            value={medicines.length}
            subText={`Đang bán: ${medicines.filter((m) => m.status !== 'INACTIVE').length}`}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiBox />}
            tone="purple"
            label="Tổng bản ghi kho"
            value={inventories.length}
            subText={`Tổng SL: ${inventories.reduce((s, i) => s + Number(i.quantity || 0), 0)}`}
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiAlertTriangle />}
            tone="amber"
            label="Cảnh báo sắp hết"
            value={lowStock.length}
            subText={lowStock.length > 0 ? 'Cần nhập kho bổ sung' : 'Tồn kho ổn định'}
            subMuted={lowStock.length === 0}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCheckCircle />}
            tone="green"
            label="Lượt xuất thuốc"
            value={dispenseRecords.length}
            subText={`Giá trị: ${formatCurrency(totalDispenseValue)}`}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Đang tải dữ liệu thuốc & kho dược từ Pharmacy Service..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : (
        <div className="admin-card overflow-hidden">
          {/* TABS & TOOLBAR */}
          <div className="px-3 px-md-4 pt-3 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div className="admin-tabs border-bottom-0">
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'medicines' ? 'active' : ''}`}
                onClick={() => handleTabSwitch('medicines')}
              >
                Danh mục thuốc ({medicines.length})
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'inventory' ? 'active' : ''}`}
                onClick={() => handleTabSwitch('inventory')}
              >
                Tồn kho ({inventories.length})
                {lowStock.length > 0 && (
                  <span className="badge text-bg-danger ms-1 rounded-pill">{lowStock.length}</span>
                )}
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'dispense' ? 'active' : ''}`}
                onClick={() => handleTabSwitch('dispense')}
              >
                Cấp phát / Xuất thuốc ({dispenseRecords.length})
              </button>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2 pb-2">
              <div className="position-relative" style={{ width: 210 }}>
                <input
                  type="text"
                  className="form-control form-control-sm ps-3 pe-4"
                  placeholder="Tìm mã, tên thuốc..."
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

              {activeTab === 'medicines' && (
                <select
                  className="form-select form-select-sm"
                  style={{ width: 155 }}
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="ALL">Mọi trạng thái</option>
                  <option value="ACTIVE">Đang kinh doanh</option>
                  <option value="INACTIVE">Ngừng kinh doanh</option>
                </select>
              )}

              {activeTab === 'inventory' && (
                <div className="form-check form-switch m-0 small">
                  <input
                    id="only-low-stock-switch"
                    type="checkbox"
                    className="form-check-input"
                    checked={onlyLowStock}
                    onChange={(e) => {
                      setOnlyLowStock(e.target.checked);
                      setCurrentPage(1);
                    }}
                  />
                  <label htmlFor="only-low-stock-switch" className="form-check-label">
                    Chỉ xem sắp hết
                  </label>
                </div>
              )}

              {activeTab === 'dispense' && (
                <input
                  type="number"
                  min={1}
                  className="form-control form-control-sm"
                  style={{ width: 145 }}
                  placeholder="Lọc mã đơn thuốc..."
                  value={prescriptionFilter}
                  onChange={(e) => {
                    setPrescriptionFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              )}

              <button
                type="button"
                className="btn btn-sm btn-light border"
                onClick={fetchData}
              >
                <FiRefreshCw size={14} />
              </button>

              {activeTab === 'medicines' && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary fw-medium d-inline-flex align-items-center gap-1"
                  onClick={openCreateMedicine}
                >
                  <FiPlus size={14} />
                  Thêm thuốc
                </button>
              )}

              {activeTab === 'inventory' && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary fw-medium d-inline-flex align-items-center gap-1"
                  onClick={() => openImportStock()}
                >
                  <FiUpload size={14} />
                  Nhập kho
                </button>
              )}

              {activeTab === 'dispense' && (
                <>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary fw-medium d-inline-flex align-items-center gap-1"
                    onClick={() => setAutoDispenseOpen(true)}
                  >
                    <FiSend size={14} />
                    Cấp phát theo đơn
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary fw-medium d-inline-flex align-items-center gap-1"
                    onClick={() => setManualDispenseOpen(true)}
                  >
                    <FiPlus size={14} />
                    Xuất thủ công
                  </button>
                </>
              )}
            </div>
          </div>

          {/* TABLES */}
          <div className="table-responsive">
            <table className="table admin-table">
              {activeTab === 'medicines' && (
                <>
                  <thead>
                    <tr>
                      <th>Mã thuốc</th>
                      <th>Tên thuốc</th>
                      <th>Đơn vị / Hãng SX</th>
                      <th>Đơn giá</th>
                      <th>Tồn kho</th>
                      <th>Hạn dùng</th>
                      <th>Trạng thái</th>
                      <th className="text-end">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center text-muted py-4">
                          Chưa có thuốc nào trong danh mục. Nhấn &ldquo;Thêm thuốc&rdquo; để tạo mới.
                        </td>
                      </tr>
                    ) : (
                      paginatedRows.map((med) => {
                        const st = MEDICINE_STATUS[med.status] || {
                          label: med.status || 'ACTIVE',
                          badge: 'secondary',
                        };
                        return (
                          <tr key={med.id}>
                            <td className="fw-semibold text-primary">{med.medicineCode}</td>
                            <td>
                              <div className="fw-semibold text-dark">{med.medicineName}</div>
                              {med.description && (
                                <div className="text-muted small text-truncate" style={{ maxWidth: 220 }}>
                                  {med.description}
                                </div>
                              )}
                            </td>
                            <td>
                              <div>{med.unit}</div>
                              <div className="text-muted small">{med.manufacturer || '—'}</div>
                            </td>
                            <td className="fw-semibold">{formatCurrency(med.price)}</td>
                            <td>
                              <span className="fw-semibold">{med.totalStock ?? 0}</span>{' '}
                              <span className="text-muted small">{med.unit}</span>
                            </td>
                            <td>{formatDate(med.expiryDate)}</td>
                            <td>
                              <StatusBadge label={st.label} variant={st.badge} />
                            </td>
                            <td className="text-end">
                              <div className="d-inline-flex gap-1">
                                <button
                                  type="button"
                                  className="admin-action-btn success"
                                  title="Nhập kho nhanh"
                                  onClick={() => openImportStock(med.id)}
                                >
                                  <FiUpload size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="admin-action-btn"
                                  title="Chỉnh sửa"
                                  onClick={() => openEditMedicine(med)}
                                >
                                  <FiEdit2 size={15} />
                                </button>
                                {med.status !== 'INACTIVE' && (
                                  <button
                                    type="button"
                                    className="admin-action-btn danger"
                                    title="Ngừng kinh doanh"
                                    onClick={() => handleDeactivateMedicine(med)}
                                  >
                                    <FiSlash size={15} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </>
              )}

              {activeTab === 'inventory' && (
                <>
                  <thead>
                    <tr>
                      <th>Mã thuốc</th>
                      <th>Tên thuốc</th>
                      <th>Số lượng tồn</th>
                      <th>Ngưỡng tối thiểu</th>
                      <th>Tình trạng</th>
                      <th>Cập nhật gần nhất</th>
                      <th className="text-end">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center text-muted py-4">
                          {onlyLowStock
                            ? 'Không có loại thuốc nào sắp hết tồn kho.'
                            : 'Chưa có dữ liệu tồn kho. Nhấn "Nhập kho" để thêm hàng.'}
                        </td>
                      </tr>
                    ) : (
                      paginatedRows.map((inv) => (
                        <tr key={inv.id}>
                          <td className="fw-semibold text-primary">{inv.medicineCode || `#${inv.medicineId}`}</td>
                          <td>
                            <div className="fw-semibold text-dark">{inv.medicineName}</div>
                            <div className="text-muted small">Đơn vị: {inv.unit || '—'}</div>
                          </td>
                          <td className="fw-bold fs-6">
                            <span className={inv.lowStock ? 'text-danger' : 'text-dark'}>
                              {inv.quantity}
                            </span>
                          </td>
                          <td>{inv.minimumQuantity}</td>
                          <td>
                            <StatusBadge
                              label={inv.lowStock ? 'Sắp hết hàng' : 'Đủ tồn kho'}
                              variant={inv.lowStock ? 'danger' : 'success'}
                            />
                          </td>
                          <td className="small text-muted">{formatDateTime(inv.updatedAt)}</td>
                          <td className="text-end">
                            <div className="d-inline-flex gap-1">
                              <button
                                type="button"
                                className="admin-action-btn success"
                                title="Nhập thêm hàng"
                                onClick={() => openImportStock(inv.medicineId)}
                              >
                                <FiUpload size={14} />
                              </button>
                              <button
                                type="button"
                                className="admin-action-btn"
                                title="Điều chỉnh tồn kho"
                                onClick={() => openEditInventory(inv)}
                              >
                                <FiEdit2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </>
              )}

              {activeTab === 'dispense' && (
                <>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Đơn thuốc</th>
                      <th>Thuốc xuất</th>
                      <th>Số lượng</th>
                      <th>Đơn giá</th>
                      <th>Thành tiền</th>
                      <th>Thời gian xuất</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center text-muted py-4">
                          Chưa có lịch sử xuất / cấp phát thuốc.
                        </td>
                      </tr>
                    ) : (
                      paginatedRows.map((d) => (
                        <tr key={d.id}>
                          <td className="text-muted">#{d.id}</td>
                          <td className="fw-semibold text-primary">Đơn #{d.prescriptionId}</td>
                          <td>
                            <div className="fw-semibold text-dark">{d.medicineName}</div>
                            <div className="text-muted small">{d.medicineCode}</div>
                          </td>
                          <td className="fw-semibold">
                            {d.quantity} {d.unit || ''}
                          </td>
                          <td>{formatCurrency(d.unitPrice)}</td>
                          <td className="fw-semibold text-success">{formatCurrency(d.totalPrice)}</td>
                          <td className="small text-muted">{formatDateTime(d.dispensedAt)}</td>
                          <td>
                            <StatusBadge
                              label={d.status === 'DISPENSED' ? 'Đã cấp phát' : d.status}
                              variant={d.status === 'DISPENSED' ? 'success' : 'secondary'}
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </>
              )}
            </table>
          </div>

          <PaginationBar
            totalItems={filteredRows.length}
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

      {/* Modal Thêm / Sửa Thuốc */}
      <AdminModal
        open={medModalOpen}
        title={editingMed ? `Cập nhật thuốc — ${editingMed.medicineCode}` : 'Thêm thuốc mới'}
        size="lg"
        onClose={() => setMedModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light border btn-sm"
              onClick={() => setMedModalOpen(false)}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="medicine-form"
              className="btn btn-primary btn-sm"
              disabled={submittingMed}
            >
              {submittingMed ? 'Đang lưu...' : editingMed ? 'Lưu thay đổi' : 'Thêm thuốc'}
            </button>
          </>
        }
      >
        <form id="medicine-form" onSubmit={handleMedicineSubmit}>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label small fw-semibold">
                Mã thuốc <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="VD: PARA500"
                value={medForm.medicineCode}
                onChange={(e) => setMedForm({ ...medForm, medicineCode: e.target.value })}
              />
            </div>
            <div className="col-md-8">
              <label className="form-label small fw-semibold">
                Tên thuốc <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="VD: Paracetamol 500mg"
                value={medForm.medicineName}
                onChange={(e) => setMedForm({ ...medForm, medicineName: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">
                Đơn vị tính <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="Viên, Hộp, Chai..."
                value={medForm.unit}
                onChange={(e) => setMedForm({ ...medForm, unit: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">
                Giá bán (VNĐ) <span className="text-danger">*</span>
              </label>
              <input
                type="number"
                min={0}
                step={100}
                className="form-control"
                required
                value={medForm.price}
                onChange={(e) => setMedForm({ ...medForm, price: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Hạn sử dụng</label>
              <input
                type="date"
                className="form-control"
                value={medForm.expiryDate}
                onChange={(e) => setMedForm({ ...medForm, expiryDate: e.target.value })}
              />
            </div>
            <div className="col-md-8">
              <label className="form-label small fw-semibold">Nhà sản xuất</label>
              <input
                type="text"
                className="form-control"
                placeholder="VD: Dược Hậu Giang (DHG Pharma)"
                value={medForm.manufacturer}
                onChange={(e) => setMedForm({ ...medForm, manufacturer: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Trạng thái</label>
              <select
                className="form-select"
                value={medForm.status}
                onChange={(e) => setMedForm({ ...medForm, status: e.target.value })}
              >
                <option value="ACTIVE">Đang kinh doanh</option>
                <option value="INACTIVE">Ngừng kinh doanh</option>
              </select>
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">Mô tả / Chỉ định</label>
              <textarea
                className="form-control"
                rows={2}
                value={medForm.description}
                onChange={(e) => setMedForm({ ...medForm, description: e.target.value })}
              />
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Modal Nhập kho / Cập nhật tồn kho */}
      <AdminModal
        open={invModalOpen}
        title={editingInv ? `Điều chỉnh tồn kho — ${editingInv.medicineName}` : 'Nhập kho thuốc'}
        onClose={() => setInvModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light border btn-sm"
              onClick={() => setInvModalOpen(false)}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="inventory-form"
              className="btn btn-primary btn-sm"
              disabled={submittingInv}
            >
              {submittingInv ? 'Đang lưu...' : editingInv ? 'Cập nhật kho' : 'Xác nhận nhập kho'}
            </button>
          </>
        }
      >
        <form id="inventory-form" onSubmit={handleInventorySubmit}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label small fw-semibold">
                Thuốc <span className="text-danger">*</span>
              </label>
              <select
                className="form-select"
                required
                disabled={Boolean(editingInv)}
                value={invForm.medicineId}
                onChange={(e) => setInvForm({ ...invForm, medicineId: e.target.value })}
              >
                <option value="">-- Chọn thuốc --</option>
                {medicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.medicineCode} — {m.medicineName} (Hiện tồn: {m.totalStock ?? 0})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                {editingInv ? 'Số lượng tồn mới' : 'Số lượng nhập thêm'}{' '}
                <span className="text-danger">*</span>
              </label>
              <input
                type="number"
                min={0}
                className="form-control"
                required
                value={invForm.quantity}
                onChange={(e) => setInvForm({ ...invForm, quantity: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Ngưỡng cảnh báo tối thiểu</label>
              <input
                type="number"
                min={0}
                className="form-control"
                value={invForm.minimumQuantity}
                onChange={(e) => setInvForm({ ...invForm, minimumQuantity: e.target.value })}
              />
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Modal Cấp phát tự động theo Đơn thuốc (OpenFeign -> Medical Service) */}
      <AdminModal
        open={autoDispenseOpen}
        title="Cấp phát thuốc tự động theo đơn"
        onClose={() => setAutoDispenseOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light border btn-sm"
              onClick={() => setAutoDispenseOpen(false)}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="auto-dispense-form"
              className="btn btn-primary btn-sm"
              disabled={submittingAutoDispense}
            >
              {submittingAutoDispense ? 'Đang xuất kho...' : 'Cấp phát ngay'}
            </button>
          </>
        }
      >
        <form id="auto-dispense-form" onSubmit={handleAutoDispenseSubmit}>
          <div className="alert alert-info small py-2 mb-3">
            Pharmacy Service sẽ gọi Medical Service qua OpenFeign để lấy chi tiết đơn thuốc, tự
            động trừ tồn kho và cập nhật trạng thái đơn sang <strong>DISPENSED</strong>.
          </div>

          {pendingPrescriptions.length > 0 && (
            <div className="mb-3">
              <label className="form-label small fw-semibold">
                Chọn nhanh đơn thuốc đang chờ (PENDING)
              </label>
              <select
                className="form-select"
                value={autoPrescriptionId}
                onChange={(e) => setAutoPrescriptionId(e.target.value)}
              >
                <option value="">-- Chọn đơn thuốc --</option>
                {pendingPrescriptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    Đơn #{p.id} (HS #{p.recordId} · BN #{p.patientId} · {(p.details || []).length}{' '}
                    loại thuốc)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="form-label small fw-semibold">
              Hoặc nhập mã đơn thuốc (Prescription ID) <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              min={1}
              required
              className="form-control"
              placeholder="VD: 1"
              value={autoPrescriptionId}
              onChange={(e) => setAutoPrescriptionId(e.target.value)}
            />
          </div>
        </form>
      </AdminModal>

      {/* Modal Xuất thuốc thủ công */}
      <AdminModal
        open={manualDispenseOpen}
        title="Xuất / Bán thuốc thủ công"
        size="lg"
        onClose={() => setManualDispenseOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light border btn-sm"
              onClick={() => setManualDispenseOpen(false)}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="manual-dispense-form"
              className="btn btn-primary btn-sm"
              disabled={submittingManualDispense}
            >
              {submittingManualDispense ? 'Đang xuất thuốc...' : 'Xác nhận xuất thuốc'}
            </button>
          </>
        }
      >
        <form id="manual-dispense-form" onSubmit={handleManualDispenseSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-semibold">
              Mã đơn thuốc (Prescription ID) <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              min={1}
              required
              className="form-control"
              placeholder="Nhập mã đơn thuốc cần xuất"
              value={manualPrescriptionId}
              onChange={(e) => setManualPrescriptionId(e.target.value)}
            />
          </div>

          <div className="d-flex align-items-center justify-content-between mb-2">
            <label className="form-label small fw-semibold mb-0">Danh sách thuốc xuất</label>
            <button
              type="button"
              className="btn btn-outline-primary btn-sm py-0 px-2"
              onClick={() => setManualItems((prev) => [...prev, { medicineId: '', quantity: 1 }])}
            >
              <FiPlus size={13} className="me-1" />
              Thêm dòng
            </button>
          </div>

          <div className="d-flex flex-column gap-2">
            {manualItems.map((it, idx) => (
              <div key={idx} className="row g-2 align-items-center">
                <div className="col-8">
                  <select
                    className="form-select form-select-sm"
                    required
                    value={it.medicineId}
                    onChange={(e) =>
                      setManualItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, medicineId: e.target.value } : row,
                        ),
                      )
                    }
                  >
                    <option value="">-- Chọn thuốc --</option>
                    {medicines
                      .filter((m) => m.status !== 'INACTIVE')
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.medicineCode} — {m.medicineName} (Tồn: {m.totalStock ?? 0})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="col-3">
                  <input
                    type="number"
                    min={1}
                    required
                    className="form-control form-control-sm"
                    placeholder="Số lượng"
                    value={it.quantity}
                    onChange={(e) =>
                      setManualItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, quantity: e.target.value } : row,
                        ),
                      )
                    }
                  />
                </div>
                <div className="col-1 text-end">
                  <button
                    type="button"
                    className="admin-action-btn danger"
                    disabled={manualItems.length <= 1}
                    onClick={() =>
                      setManualItems((prev) =>
                        prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx),
                      )
                    }
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
