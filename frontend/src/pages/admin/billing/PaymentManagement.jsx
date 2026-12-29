import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  FiCheckCircle,
  FiCreditCard,
  FiDollarSign,
  FiEye,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiXCircle,
} from 'react-icons/fi';
import billingService from '../../../services/billingService';
import StatCard from '../../../components/shared/StatCard';
import StatusBadge from '../../../components/shared/StatusBadge';
import PaginationBar from '../../../components/shared/PaginationBar';
import AdminModal from '../../../components/shared/AdminModal';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorState from '../../../components/common/ErrorState';
import {
  INVOICE_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
} from '../../../utils/constants';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import { showErrorAlert, showSuccessAlert } from '../../../utils/alerts';

const EMPTY_FORM = {
  invoiceId: '',
  paymentMethod: 'CASH',
  amount: '',
  paymentStatus: 'SUCCESS',
  transactionReference: '',
};

export default function PaymentManagement() {
  const outletContext = useOutletContext() || {};
  const globalSearch = outletContext.globalSearch || '';

  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [createOpen, setCreateOpen] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [detailPayment, setDetailPayment] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [payRes, invRes] = await Promise.allSettled([
        billingService.getPayments(),
        billingService.getInvoices(),
      ]);
      if (payRes.status === 'rejected') {
        throw payRes.reason;
      }
      setPayments(Array.isArray(payRes.value) ? payRes.value : []);
      setInvoices(invRes.status === 'fulfilled' && Array.isArray(invRes.value) ? invRes.value : []);
    } catch (err) {
      setError(err?.message || 'Không thể tải lịch sử thanh toán từ Billing Service.');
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

  const payableInvoices = useMemo(
    () => invoices.filter((inv) => inv.status === 'UNPAID' || inv.status === 'PARTIALLY_PAID'),
    [invoices],
  );

  const effectiveSearch = (keyword || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return payments.filter((p) => {
      const matchStatus = statusFilter === 'ALL' || p.paymentStatus === statusFilter;
      const matchMethod = methodFilter === 'ALL' || p.paymentMethod === methodFilter;
      const text = `${p.paymentCode || ''} ${p.invoiceCode || ''} ${p.paymentMethod || ''} ${p.transactionReference || ''}`.toLowerCase();
      return matchStatus && matchMethod && (!effectiveSearch || text.includes(effectiveSearch));
    });
  }, [payments, statusFilter, methodFilter, effectiveSearch]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const stats = useMemo(() => {
    const successList = payments.filter((p) => p.paymentStatus === 'SUCCESS');
    const failedCount = payments.filter((p) => p.paymentStatus === 'FAILED').length;
    const totalSuccessAmount = successList.reduce((s, p) => s + Number(p.amount || 0), 0);
    return {
      totalCount: payments.length,
      successCount: successList.length,
      failedCount,
      totalSuccessAmount,
    };
  }, [payments]);

  const openCreateModal = () => {
    const first = payableInvoices[0];
    setFormData({
      invoiceId: first?.id || '',
      paymentMethod: 'CASH',
      amount: first ? Number(first.remainingAmount ?? first.finalAmount ?? 0) : '',
      paymentStatus: 'SUCCESS',
      transactionReference: '',
    });
    setCreateOpen(true);
  };

  const handleInvoiceChange = (invoiceId) => {
    const found = invoices.find((i) => String(i.id) === String(invoiceId));
    setFormData((prev) => ({
      ...prev,
      invoiceId,
      amount: found ? Number(found.remainingAmount ?? found.finalAmount ?? 0) : prev.amount,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await billingService.processPayment({
        invoiceId: Number(formData.invoiceId),
        paymentMethod: formData.paymentMethod,
        amount: Number(formData.amount),
        paymentStatus: formData.paymentStatus,
        transactionReference: formData.transactionReference.trim() || null,
      });
      await showSuccessAlert('Thành công', 'Đã ghi nhận giao dịch thanh toán.');
      setCreateOpen(false);
      fetchData();
    } catch (err) {
      const msg = err?.fieldErrors
        ? Object.values(err.fieldErrors).join('\n')
        : err?.message;
      showErrorAlert('Không thể xử lý thanh toán', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCreditCard />}
            tone="blue"
            label="Tổng giao dịch"
            value={stats.totalCount}
            subText="Billing Service"
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiDollarSign />}
            tone="green"
            label="Tổng tiền đã thu"
            value={formatCurrency(stats.totalSuccessAmount)}
            subText="Giao dịch SUCCESS"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCheckCircle />}
            tone="purple"
            label="Giao dịch thành công"
            value={stats.successCount}
            subText={`${payableInvoices.length} hóa đơn còn nợ`}
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiXCircle />}
            tone="amber"
            label="Giao dịch thất bại"
            value={stats.failedCount}
            subText="Trạng thái FAILED"
            subMuted={stats.failedCount === 0}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Đang tải lịch sử thanh toán từ Billing Service..." />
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
                  placeholder="Tìm mã GD, mã HĐ, mã tham chiếu..."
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
                style={{ width: 165 }}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Mọi trạng thái</option>
                {Object.entries(PAYMENT_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>

              <select
                className="form-select form-select-sm"
                style={{ width: 175 }}
                value={methodFilter}
                onChange={(e) => {
                  setMethodFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Mọi phương thức</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.value}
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
                Ghi nhận thanh toán
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table admin-table">
              <thead>
                <tr>
                  <th>Mã giao dịch</th>
                  <th>Hóa đơn</th>
                  <th>Phương thức</th>
                  <th>Số tiền</th>
                  <th>Mã tham chiếu</th>
                  <th>Trạng thái GD</th>
                  <th>Thời gian</th>
                  <th className="text-end">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-muted py-4">
                      Chưa có giao dịch thanh toán nào phù hợp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  paginated.map((p) => {
                    const pst = PAYMENT_STATUS[p.paymentStatus] || {
                      label: p.paymentStatus,
                      badge: 'secondary',
                    };
                    const ist = INVOICE_STATUS[p.invoiceStatus] || {
                      label: p.invoiceStatus,
                      badge: 'secondary',
                    };
                    return (
                      <tr key={p.id}>
                        <td className="fw-semibold text-primary">{p.paymentCode}</td>
                        <td>
                          <div className="fw-semibold text-dark">{p.invoiceCode || `HĐ #${p.invoiceId}`}</div>
                          <div className="mt-1">
                            <StatusBadge label={ist.label} variant={ist.badge} />
                          </div>
                        </td>
                        <td className="fw-medium">{p.paymentMethod}</td>
                        <td className="fw-bold text-dark">{formatCurrency(p.amount)}</td>
                        <td className="small text-muted">{p.transactionReference || '—'}</td>
                        <td>
                          <StatusBadge label={pst.label} variant={pst.badge} />
                        </td>
                        <td className="small text-muted">
                          {formatDateTime(p.paidAt || p.createdAt)}
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="admin-action-btn"
                            title="Xem chi tiết"
                            onClick={() => setDetailPayment(p)}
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

      {/* Modal Tạo giao dịch thanh toán */}
      <AdminModal
        open={createOpen}
        title="Ghi nhận giao dịch thanh toán"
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
              form="payment-create-form"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? 'Đang xử lý...' : 'Xác nhận thanh toán'}
            </button>
          </>
        }
      >
        <form id="payment-create-form" onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label small fw-semibold">
                Hóa đơn cần thanh toán <span className="text-danger">*</span>
              </label>
              {payableInvoices.length > 0 ? (
                <select
                  className="form-select"
                  required
                  value={formData.invoiceId}
                  onChange={(e) => handleInvoiceChange(e.target.value)}
                >
                  <option value="">-- Chọn hóa đơn chưa thanh toán --</option>
                  {payableInvoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceCode} — BN #{inv.patientId} (Còn nợ:{' '}
                      {formatCurrency(inv.remainingAmount ?? inv.finalAmount)})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  min={1}
                  required
                  className="form-control"
                  placeholder="Nhập Invoice ID"
                  value={formData.invoiceId}
                  onChange={(e) => setFormData({ ...formData, invoiceId: e.target.value })}
                />
              )}
            </div>

            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Phương thức thanh toán <span className="text-danger">*</span>
              </label>
              <select
                className="form-select"
                required
                value={formData.paymentMethod}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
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
                Số tiền (VNĐ) <span className="text-danger">*</span>
              </label>
              <input
                type="number"
                min={1}
                required
                className="form-control"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label small fw-semibold">Trạng thái kết quả</label>
              <select
                className="form-select"
                value={formData.paymentStatus}
                onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value })}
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
                placeholder="VD: VNPAY-998877"
                value={formData.transactionReference}
                onChange={(e) =>
                  setFormData({ ...formData, transactionReference: e.target.value })
                }
              />
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Modal Chi tiết Thanh toán */}
      <AdminModal
        open={Boolean(detailPayment)}
        title={detailPayment ? `Chi tiết giao dịch — ${detailPayment.paymentCode}` : 'Chi tiết'}
        onClose={() => setDetailPayment(null)}
        footer={
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setDetailPayment(null)}
          >
            Đóng
          </button>
        }
      >
        {detailPayment && (
          <div className="row g-3 small">
            <div className="col-6">
              <div className="text-muted">Mã giao dịch</div>
              <div className="fw-semibold text-primary">{detailPayment.paymentCode}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Trạng thái giao dịch</div>
              <StatusBadge
                label={PAYMENT_STATUS[detailPayment.paymentStatus]?.label || detailPayment.paymentStatus}
                variant={PAYMENT_STATUS[detailPayment.paymentStatus]?.badge || 'secondary'}
              />
            </div>
            <div className="col-6">
              <div className="text-muted">Mã hóa đơn</div>
              <div className="fw-semibold">{detailPayment.invoiceCode || `#${detailPayment.invoiceId}`}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Trạng thái hóa đơn</div>
              <StatusBadge
                label={INVOICE_STATUS[detailPayment.invoiceStatus]?.label || detailPayment.invoiceStatus}
                variant={INVOICE_STATUS[detailPayment.invoiceStatus]?.badge || 'secondary'}
              />
            </div>
            <div className="col-6">
              <div className="text-muted">Phương thức</div>
              <div className="fw-semibold">{detailPayment.paymentMethod}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Số tiền</div>
              <div className="fw-bold text-success">{formatCurrency(detailPayment.amount)}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Mã tham chiếu</div>
              <div className="fw-medium">{detailPayment.transactionReference || '—'}</div>
            </div>
            <div className="col-6">
              <div className="text-muted">Thời điểm thanh toán</div>
              <div className="fw-medium">
                {formatDateTime(detailPayment.paidAt || detailPayment.createdAt)}
              </div>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
