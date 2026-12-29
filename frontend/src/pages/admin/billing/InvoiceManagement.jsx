import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  FiCheckCircle,
  FiCreditCard,
  FiDollarSign,
  FiEye,
  FiFileText,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
  FiXCircle,
} from 'react-icons/fi';
import billingService from '../../../services/billingService';
import clinicService from '../../../services/clinicService';
import StatCard from '../../../components/shared/StatCard';
import StatusBadge from '../../../components/shared/StatusBadge';
import PaginationBar from '../../../components/shared/PaginationBar';
import AdminModal from '../../../components/shared/AdminModal';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorState from '../../../components/common/ErrorState';
import {
  INVOICE_ITEM_TYPES,
  INVOICE_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
} from '../../../utils/constants';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import {
  showConfirmAlert,
  showErrorAlert,
  showSuccessAlert,
} from '../../../utils/alerts';

const EMPTY_CREATE_FORM = {
  invoiceCode: '',
  patientId: '',
  appointmentId: '',
  prescriptionId: '',
  includeConsultationFee: false,
  discountAmount: 0,
};

const EMPTY_ITEM = {
  itemType: 'CONSULTATION',
  description: '',
  quantity: 1,
  unitPrice: 0,
};

const EMPTY_PAYMENT_FORM = {
  paymentMethod: 'CASH',
  amount: '',
  paymentStatus: 'SUCCESS',
  transactionReference: '',
};

export default function InvoiceManagement() {
  const outletContext = useOutletContext() || {};
  const globalSearch = outletContext.globalSearch || '';

  const [invoices, setInvoices] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Create Invoice Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
  const [createItems, setCreateItems] = useState([{ ...EMPTY_ITEM }]);
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Detail Modal
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [invoicePayments, setInvoicePayments] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [addDetailForm, setAddDetailForm] = useState({ ...EMPTY_ITEM });
  const [submittingDetail, setSubmittingDetail] = useState(false);

  // Quick Pay Modal
  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState(EMPTY_PAYMENT_FORM);
  const [submittingPay, setSubmittingPay] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [invRes, patRes, apptRes] = await Promise.allSettled([
        billingService.getInvoices(),
        clinicService.getPatients(),
        clinicService.getAppointments(),
      ]);

      if (invRes.status === 'rejected') {
        throw invRes.reason;
      }

      setInvoices(Array.isArray(invRes.value) ? invRes.value : []);
      setPatients(patRes.status === 'fulfilled' && Array.isArray(patRes.value) ? patRes.value : []);
      setAppointments(
        apptRes.status === 'fulfilled' && Array.isArray(apptRes.value) ? apptRes.value : [],
      );
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách hóa đơn từ Billing Service.');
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

  const effectiveSearch = (keyword || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return invoices.filter((inv) => {
      const matchStatus = statusFilter === 'ALL' || inv.status === statusFilter;
      const pName = patientMap[inv.patientId]?.fullName || '';
      const text = `${inv.invoiceCode || ''} ${pName} ${inv.patientId || ''} ${inv.appointmentId || ''}`.toLowerCase();
      return matchStatus && (!effectiveSearch || text.includes(effectiveSearch));
    });
  }, [invoices, statusFilter, patientMap, effectiveSearch]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const stats = useMemo(() => {
    const totalFinal = invoices
      .filter((i) => i.status !== 'CANCELLED')
      .reduce((s, i) => s + Number(i.finalAmount || 0), 0);
    const totalPaid = invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
    const unpaidCount = invoices.filter(
      (i) => i.status === 'UNPAID' || i.status === 'PARTIALLY_PAID',
    ).length;
    const paidCount = invoices.filter((i) => i.status === 'PAID').length;
    return { totalFinal, totalPaid, unpaidCount, paidCount };
  }, [invoices]);

  const refreshDetail = useCallback(async (invoiceId) => {
    setDetailLoading(true);
    try {
      const [freshInv, pays] = await Promise.all([
        billingService.getInvoiceById(invoiceId),
        billingService.getPaymentsByInvoice(invoiceId),
      ]);
      setSelectedInvoice(freshInv);
      setInvoicePayments(Array.isArray(pays) ? pays : []);
      setInvoices((prev) => prev.map((i) => (i.id === invoiceId ? freshInv : i)));
    } catch (err) {
      showErrorAlert('Không thể tải chi tiết hóa đơn', err?.message);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const openDetailModal = (inv) => {
    setSelectedInvoice(inv);
    setInvoicePayments([]);
    setAddDetailForm({ ...EMPTY_ITEM });
    refreshDetail(inv.id);
  };

  const openCreateModal = () => {
    setCreateForm({
      ...EMPTY_CREATE_FORM,
      patientId: patients[0]?.id || '',
    });
    setCreateItems([{ ...EMPTY_ITEM }]);
    setCreateOpen(true);
  };

  const handleAppointmentSelect = (apptId) => {
    const appt = appointments.find((a) => String(a.id) === String(apptId));
    setCreateForm((prev) => ({
      ...prev,
      appointmentId: apptId,
      patientId: appt?.patientId || prev.patientId,
      includeConsultationFee: Boolean(apptId),
    }));
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSubmittingCreate(true);
    try {
      const validItems = createItems
        .filter((it) => it.description.trim())
        .map((it) => ({
          itemType: it.itemType,
          description: it.description.trim(),
          quantity: Number(it.quantity || 1),
          unitPrice: Number(it.unitPrice || 0),
        }));

      const payload = {
        invoiceCode: createForm.invoiceCode.trim() || null,
        patientId: Number(createForm.patientId),
        appointmentId: createForm.appointmentId ? Number(createForm.appointmentId) : null,
        prescriptionId: createForm.prescriptionId ? Number(createForm.prescriptionId) : null,
        includeConsultationFee: Boolean(createForm.includeConsultationFee),
        discountAmount: Number(createForm.discountAmount || 0),
        items: validItems.length > 0 ? validItems : null,
      };

      await billingService.createInvoice(payload);
      await showSuccessAlert('Thành công', 'Đã tạo hóa đơn mới.');
      setCreateOpen(false);
      fetchData();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể tạo hóa đơn', msg);
    } finally {
      setSubmittingCreate(false);
    }
  };

  const handleAddDetailSubmit = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    setSubmittingDetail(true);
    try {
      await billingService.addInvoiceDetail(selectedInvoice.id, {
        itemType: addDetailForm.itemType,
        description: addDetailForm.description.trim(),
        quantity: Number(addDetailForm.quantity || 1),
        unitPrice: Number(addDetailForm.unitPrice || 0),
      });
      setAddDetailForm({ ...EMPTY_ITEM });
      await showSuccessAlert('Thành công', 'Đã thêm hạng mục vào hóa đơn.');
      refreshDetail(selectedInvoice.id);
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể thêm hạng mục', msg);
    } finally {
      setSubmittingDetail(false);
    }
  };

  const handleCancelInvoice = async (inv) => {
    const ok = await showConfirmAlert({
      title: 'Hủy hóa đơn?',
      text: `Bạn có chắc chắn muốn hủy hóa đơn ${inv.invoiceCode}? (Chỉ hủy được khi chưa thanh toán hoàn tất)`,
      confirmButtonText: 'Hủy hóa đơn',
    });
    if (!ok) return;

    try {
      await billingService.cancelInvoice(inv.id);
      await showSuccessAlert('Đã hủy', `Hóa đơn ${inv.invoiceCode} đã chuyển sang trạng thái hủy.`);
      if (selectedInvoice?.id === inv.id) {
        refreshDetail(inv.id);
      }
      fetchData();
    } catch (err) {
      showErrorAlert('Không thể hủy hóa đơn', err?.message);
    }
  };

  const openPayModal = (inv) => {
    setPayTarget(inv);
    setPayForm({
      paymentMethod: 'CASH',
      amount: Number(inv.remainingAmount ?? inv.finalAmount ?? 0),
      paymentStatus: 'SUCCESS',
      transactionReference: '',
    });
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    setSubmittingPay(true);
    try {
      await billingService.processPayment({
        invoiceId: payTarget.id,
        paymentMethod: payForm.paymentMethod,
        amount: Number(payForm.amount),
        paymentStatus: payForm.paymentStatus,
        transactionReference: payForm.transactionReference.trim() || null,
      });
      await showSuccessAlert('Thành công', `Đã ghi nhận thanh toán cho hóa đơn ${payTarget.invoiceCode}.`);
      const targetId = payTarget.id;
      setPayTarget(null);
      if (selectedInvoice?.id === targetId) {
        refreshDetail(targetId);
      }
      fetchData();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Thanh toán thất bại', msg);
    } finally {
      setSubmittingPay(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {/* KPI CARDS */}
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiFileText />}
            tone="blue"
            label="Tổng hóa đơn"
            value={invoices.length}
            subText={`Tổng giá trị: ${formatCurrency(stats.totalFinal)}`}
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiDollarSign />}
            tone="green"
            label="Tổng đã thu"
            value={formatCurrency(stats.totalPaid)}
            subText="Giao dịch thành công"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCreditCard />}
            tone="amber"
            label="Chờ thanh toán"
            value={stats.unpaidCount}
            subText="UNPAID & PARTIALLY_PAID"
            subMuted={stats.unpaidCount === 0}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCheckCircle />}
            tone="purple"
            label="Đã hoàn tất"
            value={stats.paidCount}
            subText="Trạng thái PAID"
            subMuted
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Đang tải danh sách hóa đơn từ Billing Service..." />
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
                  placeholder="Tìm mã hóa đơn, bệnh nhân..."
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
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả trạng thái</option>
                {Object.entries(INVOICE_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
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
                Lập hóa đơn mới
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table admin-table">
              <thead>
                <tr>
                  <th>Mã hóa đơn</th>
                  <th>Bệnh nhân / Lịch khám</th>
                  <th>Thành tiền</th>
                  <th>Đã thanh toán</th>
                  <th>Còn lại</th>
                  <th>Trạng thái</th>
                  <th>Ngày lập</th>
                  <th className="text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-muted py-4">
                      Chưa có hóa đơn nào phù hợp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  paginated.map((inv) => {
                    const st = INVOICE_STATUS[inv.status] || {
                      label: inv.status,
                      badge: 'secondary',
                    };
                    const pat = patientMap[inv.patientId];
                    const canPay = inv.status === 'UNPAID' || inv.status === 'PARTIALLY_PAID';
                    const canCancel = inv.status === 'UNPAID';

                    return (
                      <tr key={inv.id}>
                        <td className="fw-semibold text-primary">{inv.invoiceCode}</td>
                        <td>
                          <div className="fw-semibold text-dark">
                            {pat ? pat.fullName : `BN #${inv.patientId}`}
                          </div>
                          <div className="text-muted small">
                            {inv.appointmentId ? `Lịch #${inv.appointmentId}` : `BN ID: ${inv.patientId}`}
                          </div>
                        </td>
                        <td className="fw-semibold">{formatCurrency(inv.finalAmount)}</td>
                        <td className="text-success fw-medium">{formatCurrency(inv.paidAmount)}</td>
                        <td className={Number(inv.remainingAmount) > 0 ? 'text-danger fw-semibold' : 'text-muted'}>
                          {formatCurrency(inv.remainingAmount)}
                        </td>
                        <td>
                          <StatusBadge label={st.label} variant={st.badge} />
                        </td>
                        <td className="small text-muted">{formatDateTime(inv.issuedAt)}</td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="admin-action-btn"
                              title="Xem chi tiết & thêm hạng mục"
                              onClick={() => openDetailModal(inv)}
                            >
                              <FiEye size={15} />
                            </button>
                            {canPay && (
                              <button
                                type="button"
                                className="admin-action-btn success"
                                title="Thanh toán hóa đơn"
                                onClick={() => openPayModal(inv)}
                              >
                                <FiCreditCard size={15} />
                              </button>
                            )}
                            {canCancel && (
                              <button
                                type="button"
                                className="admin-action-btn danger"
                                title="Hủy hóa đơn"
                                onClick={() => handleCancelInvoice(inv)}
                              >
                                <FiXCircle size={15} />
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

      {/* Modal Lập hóa đơn mới */}
      <AdminModal
        open={createOpen}
        title="Lập hóa đơn mới"
        size="lg"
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
              form="create-invoice-form"
              className="btn btn-primary btn-sm"
              disabled={submittingCreate}
            >
              {submittingCreate ? 'Đang tạo...' : 'Tạo hóa đơn'}
            </button>
          </>
        }
      >
        <form id="create-invoice-form" onSubmit={handleCreateSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Bệnh nhân <span className="text-danger">*</span>
              </label>
              {patients.length > 0 ? (
                <select
                  className="form-select"
                  required
                  value={createForm.patientId}
                  onChange={(e) => setCreateForm({ ...createForm, patientId: e.target.value })}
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
                  required
                  className="form-control"
                  placeholder="Nhập Patient ID"
                  value={createForm.patientId}
                  onChange={(e) => setCreateForm({ ...createForm, patientId: e.target.value })}
                />
              )}
            </div>

            <div className="col-md-6">
              <label className="form-label small fw-semibold">Mã hóa đơn (để trống để tự sinh)</label>
              <input
                type="text"
                className="form-control"
                placeholder="VD: INV-20261223-001"
                value={createForm.invoiceCode}
                onChange={(e) => setCreateForm({ ...createForm, invoiceCode: e.target.value })}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label small fw-semibold">Gắn lịch khám (tùy chọn)</label>
              <select
                className="form-select"
                value={createForm.appointmentId}
                onChange={(e) => handleAppointmentSelect(e.target.value)}
              >
                <option value="">-- Không gắn lịch khám --</option>
                {appointments.map((a) => (
                  <option key={a.id} value={a.id}>
                    Lịch #{a.id} · {a.patientName || `BN #${a.patientId}`} ({formatCurrency(a.consultationFee)})
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Mã đơn thuốc đã cấp phát (tự kéo tiền thuốc)
              </label>
              <input
                type="number"
                min={1}
                className="form-control"
                placeholder="Tùy chọn (VD: 1)"
                value={createForm.prescriptionId}
                onChange={(e) => setCreateForm({ ...createForm, prescriptionId: e.target.value })}
              />
            </div>

            <div className="col-md-6 d-flex align-items-end">
              <div className="form-check">
                <input
                  id="include-consult-fee"
                  type="checkbox"
                  className="form-check-input"
                  checked={createForm.includeConsultationFee}
                  disabled={!createForm.appointmentId}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, includeConsultationFee: e.target.checked })
                  }
                />
                <label htmlFor="include-consult-fee" className="form-check-label small">
                  Tự động lấy phí khám từ Clinic Service (theo lịch đã chọn)
                </label>
              </div>
            </div>

            <div className="col-md-6">
              <label className="form-label small fw-semibold">Giảm giá (VNĐ)</label>
              <input
                type="number"
                min={0}
                step={1000}
                className="form-control"
                value={createForm.discountAmount}
                onChange={(e) => setCreateForm({ ...createForm, discountAmount: e.target.value })}
              />
            </div>

            <div className="col-12">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <label className="form-label small fw-semibold mb-0">
                  Hạng mục chi phí bổ sung (tùy chọn)
                </label>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm py-0 px-2"
                  onClick={() => setCreateItems((prev) => [...prev, { ...EMPTY_ITEM }])}
                >
                  <FiPlus size={13} className="me-1" />
                  Thêm hạng mục
                </button>
              </div>

              <div className="d-flex flex-column gap-2">
                {createItems.map((it, idx) => (
                  <div key={idx} className="row g-2 align-items-center">
                    <div className="col-md-3">
                      <select
                        className="form-select form-select-sm"
                        value={it.itemType}
                        onChange={(e) =>
                          setCreateItems((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, itemType: e.target.value } : row,
                            ),
                          )
                        }
                      >
                        {INVOICE_ITEM_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-4">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Mô tả hạng mục..."
                        value={it.description}
                        onChange={(e) =>
                          setCreateItems((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, description: e.target.value } : row,
                            ),
                          )
                        }
                      />
                    </div>
                    <div className="col-md-2">
                      <input
                        type="number"
                        min={1}
                        className="form-control form-control-sm"
                        placeholder="SL"
                        value={it.quantity}
                        onChange={(e) =>
                          setCreateItems((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, quantity: e.target.value } : row,
                            ),
                          )
                        }
                      />
                    </div>
                    <div className="col-md-2">
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        className="form-control form-control-sm"
                        placeholder="Đơn giá"
                        value={it.unitPrice}
                        onChange={(e) =>
                          setCreateItems((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, unitPrice: e.target.value } : row,
                            ),
                          )
                        }
                      />
                    </div>
                    <div className="col-md-1 text-end">
                      <button
                        type="button"
                        className="admin-action-btn danger"
                        disabled={createItems.length <= 1}
                        onClick={() =>
                          setCreateItems((prev) =>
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
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Modal Chi tiết Hóa đơn */}
      <AdminModal
        open={Boolean(selectedInvoice)}
        title={selectedInvoice ? `Chi tiết hóa đơn — ${selectedInvoice.invoiceCode}` : 'Chi tiết hóa đơn'}
        size="xl"
        onClose={() => setSelectedInvoice(null)}
        footer={
          <div className="d-flex align-items-center gap-2">
            {selectedInvoice &&
              (selectedInvoice.status === 'UNPAID' ||
                selectedInvoice.status === 'PARTIALLY_PAID') && (
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  onClick={() => openPayModal(selectedInvoice)}
                >
                  <FiCreditCard className="me-1" />
                  Thu tiền hóa đơn
                </button>
              )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setSelectedInvoice(null)}
            >
              Đóng
            </button>
          </div>
        }
      >
        {selectedInvoice && (
          <div className="d-flex flex-column gap-3">
            {detailLoading && (
              <div className="small text-primary">Đang tải chi tiết từ Billing Service...</div>
            )}

            <div className="row g-3 p-3 bg-light rounded-3 border small">
              <div className="col-md-3">
                <div className="text-muted">Bệnh nhân</div>
                <div className="fw-semibold">
                  {patientMap[selectedInvoice.patientId]?.fullName ||
                    `BN #${selectedInvoice.patientId}`}
                </div>
              </div>
              <div className="col-md-3">
                <div className="text-muted">Trạng thái</div>
                <StatusBadge
                  label={INVOICE_STATUS[selectedInvoice.status]?.label || selectedInvoice.status}
                  variant={INVOICE_STATUS[selectedInvoice.status]?.badge || 'secondary'}
                />
              </div>
              <div className="col-md-2">
                <div className="text-muted">Tổng cộng / Giảm giá</div>
                <div className="fw-semibold">
                  {formatCurrency(selectedInvoice.totalAmount)} /{' '}
                  {formatCurrency(selectedInvoice.discountAmount)}
                </div>
              </div>
              <div className="col-md-2">
                <div className="text-muted">Phải thanh toán</div>
                <div className="fw-bold text-primary">
                  {formatCurrency(selectedInvoice.finalAmount)}
                </div>
              </div>
              <div className="col-md-2">
                <div className="text-muted">Còn lại</div>
                <div className="fw-bold text-danger">
                  {formatCurrency(selectedInvoice.remainingAmount)}
                </div>
              </div>
            </div>

            {/* Danh sách hạng mục */}
            <div>
              <h6 className="fw-bold small mb-2">Hạng mục chi phí ({(selectedInvoice.details || []).length})</h6>
              <div className="table-responsive">
                <table className="table admin-table border">
                  <thead>
                    <tr>
                      <th>Loại</th>
                      <th>Mô tả</th>
                      <th>SL</th>
                      <th>Đơn giá</th>
                      <th className="text-end">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedInvoice.details || []).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center text-muted py-3 small">
                          Chưa có hạng mục chi tiết nào.
                        </td>
                      </tr>
                    ) : (
                      (selectedInvoice.details || []).map((dt) => (
                        <tr key={dt.id}>
                          <td>
                            <StatusBadge label={dt.itemType} variant="info" />
                          </td>
                          <td className="fw-medium">{dt.description}</td>
                          <td>{dt.quantity}</td>
                          <td>{formatCurrency(dt.unitPrice)}</td>
                          <td className="text-end fw-semibold">{formatCurrency(dt.totalPrice)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Form thêm hạng mục (khi chưa PAID / CANCELLED) */}
            {(selectedInvoice.status === 'UNPAID' ||
              selectedInvoice.status === 'PARTIALLY_PAID') && (
              <form
                onSubmit={handleAddDetailSubmit}
                className="p-3 bg-light rounded-3 border"
              >
                <div className="fw-semibold small mb-2">Thêm hạng mục vào hóa đơn</div>
                <div className="row g-2">
                  <div className="col-md-3">
                    <select
                      className="form-select form-select-sm"
                      value={addDetailForm.itemType}
                      onChange={(e) =>
                        setAddDetailForm({ ...addDetailForm, itemType: e.target.value })
                      }
                    >
                      {INVOICE_ITEM_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <input
                      type="text"
                      required
                      className="form-control form-control-sm"
                      placeholder="Mô tả hạng mục *"
                      value={addDetailForm.description}
                      onChange={(e) =>
                        setAddDetailForm({ ...addDetailForm, description: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-1">
                    <input
                      type="number"
                      min={1}
                      required
                      className="form-control form-control-sm"
                      value={addDetailForm.quantity}
                      onChange={(e) =>
                        setAddDetailForm({ ...addDetailForm, quantity: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-2">
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      required
                      className="form-control form-control-sm"
                      placeholder="Đơn giá *"
                      value={addDetailForm.unitPrice}
                      onChange={(e) =>
                        setAddDetailForm({ ...addDetailForm, unitPrice: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-2">
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm w-100"
                      disabled={submittingDetail}
                    >
                      {submittingDetail ? 'Đang thêm...' : 'Thêm mục'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Lịch sử giao dịch thanh toán của hóa đơn */}
            <div>
              <h6 className="fw-bold small mb-2">
                Lịch sử giao dịch thanh toán ({invoicePayments.length})
              </h6>
              {invoicePayments.length === 0 ? (
                <div className="text-muted small">Hóa đơn chưa có giao dịch thanh toán nào.</div>
              ) : (
                <div className="table-responsive">
                  <table className="table admin-table border">
                    <thead>
                      <tr>
                        <th>Mã GD</th>
                        <th>Phương thức</th>
                        <th>Số tiền</th>
                        <th>Mã tham chiếu</th>
                        <th>Trạng thái</th>
                        <th>Thời gian</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoicePayments.map((p) => {
                        const pst = PAYMENT_STATUS[p.paymentStatus] || {
                          label: p.paymentStatus,
                          badge: 'secondary',
                        };
                        return (
                          <tr key={p.id}>
                            <td className="fw-semibold text-primary">{p.paymentCode}</td>
                            <td>{p.paymentMethod}</td>
                            <td className="fw-semibold">{formatCurrency(p.amount)}</td>
                            <td className="small text-muted">{p.transactionReference || '—'}</td>
                            <td>
                              <StatusBadge label={pst.label} variant={pst.badge} />
                            </td>
                            <td className="small text-muted">
                              {formatDateTime(p.paidAt || p.createdAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </AdminModal>

      {/* Modal Thanh toán nhanh hóa đơn */}
      <AdminModal
        open={Boolean(payTarget)}
        title={payTarget ? `Thanh toán hóa đơn — ${payTarget.invoiceCode}` : 'Thanh toán'}
        onClose={() => setPayTarget(null)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light border btn-sm"
              onClick={() => setPayTarget(null)}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="quick-pay-form"
              className="btn btn-success btn-sm"
              disabled={submittingPay}
            >
              {submittingPay ? 'Đang xử lý...' : 'Xác nhận thanh toán'}
            </button>
          </>
        }
      >
        {payTarget && (
          <form id="quick-pay-form" onSubmit={handlePaySubmit}>
            <div className="alert alert-light border small py-2 mb-3">
              Còn cần thanh toán:{' '}
              <strong className="text-danger">
                {formatCurrency(payTarget.remainingAmount ?? payTarget.finalAmount)}
              </strong>
            </div>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">
                  Phương thức <span className="text-danger">*</span>
                </label>
                <select
                  className="form-select"
                  required
                  value={payForm.paymentMethod}
                  onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">
                  Số tiền thanh toán (VNĐ) <span className="text-danger">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  className="form-control"
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Trạng thái giao dịch</label>
                <select
                  className="form-select"
                  value={payForm.paymentStatus}
                  onChange={(e) => setPayForm({ ...payForm, paymentStatus: e.target.value })}
                >
                  <option value="SUCCESS">Thành công (SUCCESS)</option>
                  <option value="PENDING">Đang xử lý (PENDING)</option>
                  <option value="FAILED">Thất bại (FAILED)</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Mã tham chiếu đối tác</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="VD: TXN-20261223-01"
                  value={payForm.transactionReference}
                  onChange={(e) =>
                    setPayForm({ ...payForm, transactionReference: e.target.value })
                  }
                />
              </div>
            </div>
          </form>
        )}
      </AdminModal>
    </div>
  );
}
