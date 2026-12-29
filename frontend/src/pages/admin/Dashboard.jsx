import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  FiAlertTriangle,
  FiCalendar,
  FiCheckCircle,
  FiChevronRight,
  FiClipboard,
  FiClock,
  FiDollarSign,
  FiEye,
  FiFileText,
  FiFilter,
  FiGrid,
  FiInfo,
  FiPackage,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiUserPlus,
  FiUsers,
} from 'react-icons/fi';
import StatCard from '../../components/shared/StatCard';
import DonutChartCard from '../../components/shared/DonutChartCard';
import BarChartCard from '../../components/shared/BarChartCard';
import StatusBadge from '../../components/shared/StatusBadge';
import PaginationBar from '../../components/shared/PaginationBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import clinicService from '../../services/clinicService';
import pharmacyService from '../../services/pharmacyService';
import billingService from '../../services/billingService';
import bookingService from '../../services/bookingService';
import {
  APPOINTMENT_STATUS,
  INVOICE_STATUS,
} from '../../utils/constants';
import { formatCurrency, formatDate, formatTime } from '../../utils/formatters';

function getTodayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function Dashboard() {
  const outletContext = useOutletContext() || {};
  const globalSearch = outletContext.globalSearch || '';

  const [loading, setLoading] = useState(true);
  const [failedServices, setFailedServices] = useState([]);
  const [data, setData] = useState({
    patients: [],
    appointments: [],
    specialties: [],
    doctors: [],
    medicines: [],
    lowStock: [],
    invoices: [],
    sagas: [],
  });

  const [activeTab, setActiveTab] = useState('appointments');
  const [tableSearch, setTableSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const loadDashboard = useCallback(async ({ showSpinner = true } = {}) => {
    if (showSpinner) setLoading(true);
    const checks = [
      { key: 'patients', label: 'Clinic (Bệnh nhân)', fn: () => clinicService.getPatients() },
      { key: 'appointments', label: 'Clinic (Lịch khám)', fn: () => clinicService.getAppointments() },
      { key: 'specialties', label: 'Clinic (Chuyên khoa)', fn: () => clinicService.getSpecialties() },
      { key: 'doctors', label: 'Clinic (Bác sĩ)', fn: () => clinicService.getDoctors() },
      { key: 'medicines', label: 'Pharmacy (Thuốc)', fn: () => pharmacyService.getMedicines() },
      { key: 'lowStock', label: 'Pharmacy (Tồn kho)', fn: () => pharmacyService.getLowStockInventories() },
      { key: 'invoices', label: 'Billing (Hóa đơn)', fn: () => billingService.getInvoices() },
      { key: 'sagas', label: 'Booking Orchestrator (Saga)', fn: () => bookingService.getSagas() },
    ];

    const settled = await Promise.allSettled(checks.map((c) => c.fn()));
    const nextData = {};
    const errors = [];

    settled.forEach((result, idx) => {
      const item = checks[idx];
      if (result.status === 'fulfilled' && Array.isArray(result.value)) {
        nextData[item.key] = result.value;
      } else {
        nextData[item.key] = [];
        errors.push(item.label);
      }
    });

    setData(nextData);
    setFailedServices(errors);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard({ showSpinner: false });
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDashboard]);

  const todayIso = useMemo(() => getTodayIsoDate(), []);

  const stats = useMemo(() => {
    const activePatients = data.patients.filter((p) => p.status !== 'INACTIVE').length;
    const todayAppointments = data.appointments.filter(
      (a) => a.appointmentDate === todayIso,
    ).length;
    const pendingAppointments = data.appointments.filter(
      (a) => a.status === 'PENDING',
    ).length;
    const confirmedAppointments = data.appointments.filter(
      (a) => a.status === 'CONFIRMED',
    ).length;
    const completedAppointments = data.appointments.filter(
      (a) => a.status === 'COMPLETED',
    ).length;
    const cancelledAppointments = data.appointments.filter(
      (a) => a.status === 'CANCELLED',
    ).length;

    const paidRevenue = data.invoices.reduce(
      (sum, inv) => sum + Number(inv.paidAmount || 0),
      0,
    );
    const unpaidInvoices = data.invoices.filter(
      (inv) => inv.status === 'UNPAID' || inv.status === 'PARTIALLY_PAID',
    ).length;
    const paidInvoices = data.invoices.filter((inv) => inv.status === 'PAID').length;
    const partialInvoices = data.invoices.filter(
      (inv) => inv.status === 'PARTIALLY_PAID',
    ).length;
    const cancelledInvoices = data.invoices.filter(
      (inv) => inv.status === 'CANCELLED',
    ).length;
    const failedSagas = data.sagas.filter((s) => s.currentStatus === 'FAILED').length;

    return {
      activePatients,
      todayAppointments,
      pendingAppointments,
      confirmedAppointments,
      completedAppointments,
      cancelledAppointments,
      paidRevenue,
      unpaidInvoices,
      paidInvoices,
      partialInvoices,
      cancelledInvoices,
      failedSagas,
    };
  }, [data, todayIso]);

  const appointmentDonutSegments = useMemo(
    () => [
      {
        key: 'CONFIRMED',
        label: 'Đã xác nhận',
        value: stats.confirmedAppointments,
        color: '#2563eb',
      },
      {
        key: 'COMPLETED',
        label: 'Đã hoàn thành',
        value: stats.completedAppointments,
        color: '#16a34a',
      },
      {
        key: 'PENDING',
        label: 'Chờ xác nhận',
        value: stats.pendingAppointments,
        color: '#f59e0b',
      },
      {
        key: 'CANCELLED',
        label: 'Đã hủy',
        value: stats.cancelledAppointments,
        color: '#ef4444',
      },
    ],
    [stats],
  );

  const billingBarItems = useMemo(
    () => [
      { key: 'PAID', label: 'Đã thu', value: stats.paidInvoices, color: '#16a34a' },
      {
        key: 'UNPAID',
        label: 'Chưa thu',
        value: data.invoices.filter((i) => i.status === 'UNPAID').length,
        color: '#2563eb',
      },
      {
        key: 'PARTIAL',
        label: 'Thu 1 phần',
        value: stats.partialInvoices,
        color: '#f59e0b',
      },
      {
        key: 'CANCELLED',
        label: 'Hủy HĐ',
        value: stats.cancelledInvoices,
        color: '#8b5cf6',
      },
      {
        key: 'LOWSTOCK',
        label: 'Thuốc thấp',
        value: data.lowStock.length,
        color: '#ef4444',
      },
    ],
    [data.invoices, data.lowStock.length, stats],
  );

  const specialtySummary = useMemo(() => {
    const doctorCountMap = {};
    data.doctors.forEach((doc) => {
      if (doc.specialtyId) {
        doctorCountMap[doc.specialtyId] = (doctorCountMap[doc.specialtyId] || 0) + 1;
      }
    });
    return data.specialties.slice(0, 5).map((sp) => ({
      ...sp,
      doctorCount: doctorCountMap[sp.id] || 0,
    }));
  }, [data.specialties, data.doctors]);

  const effectiveSearch = (tableSearch || globalSearch).trim().toLowerCase();

  const filteredRows = useMemo(() => {
    if (activeTab === 'appointments') {
      return data.appointments.filter((item) => {
        const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
        const text = `${item.patientName || ''} ${item.doctorName || ''} ${item.specialtyName || ''} ${item.reason || ''}`.toLowerCase();
        return matchStatus && (!effectiveSearch || text.includes(effectiveSearch));
      });
    }
    if (activeTab === 'patients') {
      return data.patients.filter((item) => {
        const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
        const text = `${item.fullName || ''} ${item.phone || ''} ${item.email || ''}`.toLowerCase();
        return matchStatus && (!effectiveSearch || text.includes(effectiveSearch));
      });
    }
    return data.invoices.filter((item) => {
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const text = `${item.invoiceCode || ''} ${item.patientId || ''} ${item.appointmentId || ''}`.toLowerCase();
      return matchStatus && (!effectiveSearch || text.includes(effectiveSearch));
    });
  }, [activeTab, data, statusFilter, effectiveSearch]);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage, pageSize]);

  const handleTabSwitch = (nextTab) => {
    setActiveTab(nextTab);
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  const notifications = useMemo(() => {
    const list = [];
    if (data.lowStock.length > 0) {
      list.push({
        id: 'low-stock',
        tone: 'danger',
        icon: <FiAlertTriangle />,
        title: `${data.lowStock.length} loại thuốc sắp hết tồn kho`,
        desc: 'Kiểm tra kho dược và thực hiện nhập hàng bổ sung.',
        to: '/admin/pharmacy',
      });
    }
    if (stats.pendingAppointments > 0) {
      list.push({
        id: 'pending-appt',
        tone: 'primary',
        icon: <FiInfo />,
        title: `Có ${stats.pendingAppointments} lịch khám chờ xác nhận`,
        desc: 'Lễ tân cần xác nhận lịch hẹn để bác sĩ tiếp nhận.',
        to: '/admin/appointments',
      });
    }
    if (stats.unpaidInvoices > 0) {
      list.push({
        id: 'unpaid-inv',
        tone: 'warning',
        icon: <FiFileText />,
        title: `${stats.unpaidInvoices} hóa đơn chưa hoàn tất thanh toán`,
        desc: 'Theo dõi và xử lý thu ngân tại mục Hóa đơn / Thanh toán.',
        to: '/admin/invoices',
      });
    }
    if (stats.failedSagas > 0) {
      list.push({
        id: 'failed-saga',
        tone: 'danger',
        icon: <FiAlertTriangle />,
        title: `${stats.failedSagas} giao dịch đặt lịch Saga thất bại`,
        desc: 'Kiểm tra nguyên nhân hoàn tác trong mục Theo dõi Saga.',
        to: '/admin/sagas',
      });
    }
    if (list.length === 0) {
      list.push({
        id: 'healthy',
        tone: 'success',
        icon: <FiCheckCircle />,
        title: 'Chưa có cảnh báo tồn đọng',
        desc: 'Lịch khám, kho thuốc và hóa đơn đang trong trạng thái bình thường.',
        to: '/admin/appointments',
      });
    }
    return list;
  }, [data.lowStock.length, stats]);

  if (loading) {
    return <LoadingSpinner message="Đang tổng hợp dữ liệu từ các Microservices..." />;
  }

  return (
    <div className="d-flex flex-column gap-4">
      {failedServices.length > 0 && (
        <div className="alert alert-warning border-0 shadow-sm d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0 rounded-3">
          <div className="small">
            <strong>Chưa kết nối được một số dịch vụ Backend:</strong>{' '}
            {failedServices.join(', ')}. Hãy kiểm tra API Gateway và các Microservices đã chạy chưa.
          </div>
          <button
            type="button"
            className="btn btn-sm btn-warning fw-semibold"
            onClick={loadDashboard}
          >
            <FiRefreshCw className="me-1" />
            Thử lại
          </button>
        </div>
      )}

      {/* ROW 1: 4 KPI STAT CARDS */}
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiUsers />}
            tone="blue"
            label="Tổng bệnh nhân"
            value={data.patients.length}
            subText={`Đang hoạt động: ${stats.activePatients}`}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCalendar />}
            tone="green"
            label="Tổng lịch khám"
            value={data.appointments.length}
            subText={`Hôm nay: ${stats.todayAppointments} lịch`}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiPackage />}
            tone="purple"
            label="Danh mục thuốc"
            value={data.medicines.length}
            subText={`Sắp hết kho: ${data.lowStock.length} loại`}
            subMuted={data.lowStock.length === 0}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiDollarSign />}
            tone="amber"
            label="Tổng hóa đơn"
            value={data.invoices.length}
            subText={`Đã thu: ${formatCurrency(stats.paidRevenue)}`}
          />
        </div>
      </div>

      {/* ROW 2 & 3: MAIN 2-COLUMN ASYMMETRIC LAYOUT */}
      <div className="row g-4 align-items-start">
        {/* LEFT COLUMN (8/12): CHARTS + TABBED DATA TABLE */}
        <div className="col-12 col-xl-8 d-flex flex-column gap-4">
          <div className="row g-4">
            <div className="col-12 col-md-6">
              <DonutChartCard
                title="Tình trạng lịch khám"
                badgeText={`Hôm nay: ${stats.todayAppointments}`}
                centerValue={data.appointments.length}
                centerLabel="Tổng lịch khám"
                segments={appointmentDonutSegments}
              />
            </div>
            <div className="col-12 col-md-6">
              <BarChartCard
                title="Hóa đơn & cảnh báo vận hành"
                badgeText={`${data.invoices.length} hóa đơn`}
                bars={billingBarItems}
              />
            </div>
          </div>

          {/* TABBED TABLE CARD */}
          <div className="admin-card overflow-hidden">
            <div className="px-3 px-md-4 pt-3 d-flex flex-wrap align-items-center justify-content-between gap-3 border-bottom">
              <div className="admin-tabs border-bottom-0">
                <button
                  type="button"
                  className={`admin-tab-btn ${activeTab === 'appointments' ? 'active' : ''}`}
                  onClick={() => handleTabSwitch('appointments')}
                >
                  Lịch khám ({data.appointments.length})
                </button>
                <button
                  type="button"
                  className={`admin-tab-btn ${activeTab === 'patients' ? 'active' : ''}`}
                  onClick={() => handleTabSwitch('patients')}
                >
                  Bệnh nhân ({data.patients.length})
                </button>
                <button
                  type="button"
                  className={`admin-tab-btn ${activeTab === 'invoices' ? 'active' : ''}`}
                  onClick={() => handleTabSwitch('invoices')}
                >
                  Hóa đơn ({data.invoices.length})
                </button>
              </div>

              <div className="d-flex flex-wrap align-items-center gap-2 pb-2">
                <div className="position-relative" style={{ width: 200 }}>
                  <input
                    type="text"
                    className="form-control form-control-sm ps-3 pe-4"
                    placeholder="Tìm trong bảng..."
                    value={tableSearch}
                    onChange={(e) => {
                      setTableSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                  <FiSearch
                    size={13}
                    className="position-absolute top-50 end-0 translate-middle-y me-2 text-muted"
                  />
                </div>

                <div className="d-inline-flex align-items-center gap-1">
                  <FiFilter size={13} className="text-muted" />
                  <select
                    className="form-select form-select-sm"
                    style={{ width: 'auto' }}
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="ALL">Tất cả trạng thái</option>
                    {activeTab === 'appointments' &&
                      Object.entries(APPOINTMENT_STATUS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    {activeTab === 'patients' && (
                      <>
                        <option value="ACTIVE">Đang hoạt động</option>
                        <option value="INACTIVE">Ngừng hoạt động</option>
                      </>
                    )}
                    {activeTab === 'invoices' &&
                      Object.entries(INVOICE_STATUS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                  </select>
                </div>

                <Link
                  to={
                    activeTab === 'appointments'
                      ? '/admin/appointments'
                      : activeTab === 'patients'
                        ? '/admin/patients'
                        : '/admin/invoices'
                  }
                  className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1 fw-medium"
                >
                  <FiPlus size={14} />
                  {activeTab === 'appointments'
                    ? 'Quản lý lịch'
                    : activeTab === 'patients'
                      ? 'Thêm bệnh nhân'
                      : 'Xem hóa đơn'}
                </Link>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table admin-table">
                {activeTab === 'appointments' && (
                  <>
                    <thead>
                      <tr>
                        <th>STT</th>
                        <th>Bệnh nhân</th>
                        <th>Bác sĩ</th>
                        <th>Chuyên khoa</th>
                        <th>Thời gian khám</th>
                        <th>Trạng thái</th>
                        <th className="text-end">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedRows.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center text-muted py-4">
                            Chưa có dữ liệu lịch khám phù hợp.
                          </td>
                        </tr>
                      ) : (
                        paginatedRows.map((row, idx) => {
                          const st = APPOINTMENT_STATUS[row.status] || {
                            label: row.status,
                            badge: 'secondary',
                          };
                          return (
                            <tr key={row.id}>
                              <td>{(currentPage - 1) * pageSize + idx + 1}</td>
                              <td>
                                <div className="fw-semibold text-dark">
                                  {row.patientName || `BN #${row.patientId}`}
                                </div>
                                <div className="text-muted small">{row.patientPhone || '—'}</div>
                              </td>
                              <td>{row.doctorName || `BS #${row.doctorId}`}</td>
                              <td>{row.specialtyName || '—'}</td>
                              <td>
                                <div>{formatDate(row.appointmentDate)}</div>
                                <div className="text-muted small">
                                  {formatTime(row.startTime)} - {formatTime(row.endTime)}
                                </div>
                              </td>
                              <td>
                                <StatusBadge label={st.label} variant={st.badge} />
                              </td>
                              <td className="text-end">
                                <Link
                                  to="/admin/appointments"
                                  className="admin-action-btn"
                                  title="Xem chi tiết"
                                >
                                  <FiEye size={15} />
                                </Link>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </>
                )}

                {activeTab === 'patients' && (
                  <>
                    <thead>
                      <tr>
                        <th>STT</th>
                        <th>Họ và tên</th>
                        <th>Số điện thoại</th>
                        <th>Email</th>
                        <th>Ngày sinh</th>
                        <th>Trạng thái</th>
                        <th className="text-end">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedRows.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center text-muted py-4">
                            Chưa có dữ liệu bệnh nhân phù hợp.
                          </td>
                        </tr>
                      ) : (
                        paginatedRows.map((row, idx) => (
                          <tr key={row.id}>
                            <td>{(currentPage - 1) * pageSize + idx + 1}</td>
                            <td className="fw-semibold text-dark">{row.fullName}</td>
                            <td>{row.phone || '—'}</td>
                            <td>{row.email || '—'}</td>
                            <td>{formatDate(row.dateOfBirth)}</td>
                            <td>
                              <StatusBadge
                                label={row.status === 'INACTIVE' ? 'Ngừng hoạt động' : 'Đang hoạt động'}
                                variant={row.status === 'INACTIVE' ? 'secondary' : 'success'}
                              />
                            </td>
                            <td className="text-end">
                              <Link
                                to="/admin/patients"
                                className="admin-action-btn"
                                title="Xem bệnh nhân"
                              >
                                <FiEye size={15} />
                              </Link>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </>
                )}

                {activeTab === 'invoices' && (
                  <>
                    <thead>
                      <tr>
                        <th>STT</th>
                        <th>Mã hóa đơn</th>
                        <th>Mã BN</th>
                        <th>Thành tiền</th>
                        <th>Đã thanh toán</th>
                        <th>Trạng thái</th>
                        <th className="text-end">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedRows.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center text-muted py-4">
                            Chưa có dữ liệu hóa đơn phù hợp.
                          </td>
                        </tr>
                      ) : (
                        paginatedRows.map((row, idx) => {
                          const st = INVOICE_STATUS[row.status] || {
                            label: row.status,
                            badge: 'secondary',
                          };
                          return (
                            <tr key={row.id}>
                              <td>{(currentPage - 1) * pageSize + idx + 1}</td>
                              <td className="fw-semibold text-dark">{row.invoiceCode}</td>
                              <td>BN #{row.patientId}</td>
                              <td className="fw-semibold">{formatCurrency(row.finalAmount)}</td>
                              <td>{formatCurrency(row.paidAmount)}</td>
                              <td>
                                <StatusBadge label={st.label} variant={st.badge} />
                              </td>
                              <td className="text-end">
                                <Link
                                  to="/admin/invoices"
                                  className="admin-action-btn"
                                  title="Xem hóa đơn"
                                >
                                  <FiEye size={15} />
                                </Link>
                              </td>
                            </tr>
                          );
                        })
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
        </div>

        {/* RIGHT COLUMN (4/12): QUICK ACTIONS + SPECIALTIES + NOTIFICATIONS */}
        <div className="col-12 col-xl-4 d-flex flex-column gap-4">
          {/* Thao tác nhanh */}
          <div className="admin-card p-3 p-md-4">
            <h6 className="fw-bold mb-3 text-dark">Thao tác nhanh</h6>
            <div className="d-flex flex-column gap-2">
              <Link to="/admin/patients" className="admin-quick-tile">
                <span className="admin-quick-icon" style={{ background: '#eaf2ff', color: '#2563eb' }}>
                  <FiUserPlus />
                </span>
                <div className="flex-grow-1 min-w-0">
                  <div className="fw-semibold small text-truncate">Tiếp nhận bệnh nhân mới</div>
                  <div className="text-muted" style={{ fontSize: 12 }}>
                    Thêm hồ sơ & tra cứu thông tin
                  </div>
                </div>
                <FiChevronRight className="text-muted flex-shrink-0" />
              </Link>

              <Link to="/admin/work-schedules" className="admin-quick-tile">
                <span className="admin-quick-icon" style={{ background: '#e6f7ee', color: '#16a34a' }}>
                  <FiClock />
                </span>
                <div className="flex-grow-1 min-w-0">
                  <div className="fw-semibold small text-truncate">Tạo lịch làm việc bác sĩ</div>
                  <div className="text-muted" style={{ fontSize: 12 }}>
                    Phân ca & chia khung giờ khám
                  </div>
                </div>
                <FiChevronRight className="text-muted flex-shrink-0" />
              </Link>

              <Link to="/admin/medical-records" className="admin-quick-tile">
                <span className="admin-quick-icon" style={{ background: '#fff4e5', color: '#d97706' }}>
                  <FiClipboard />
                </span>
                <div className="flex-grow-1 min-w-0">
                  <div className="fw-semibold small text-truncate">Khám bệnh & kê đơn thuốc</div>
                  <div className="text-muted" style={{ fontSize: 12 }}>
                    Ghi nhận chẩn đoán & đơn thuốc
                  </div>
                </div>
                <FiChevronRight className="text-muted flex-shrink-0" />
              </Link>
            </div>
          </div>

          {/* Chuyên khoa hoạt động */}
          <div className="admin-card p-3 p-md-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h6 className="fw-bold mb-0 text-dark">
                Chuyên khoa ({data.specialties.length})
              </h6>
              <Link to="/admin/specialties" className="small fw-medium text-primary">
                Xem tất cả
              </Link>
            </div>

            {specialtySummary.length === 0 ? (
              <div className="text-muted small py-2">
                Chưa có chuyên khoa nào được tạo trong Clinic Service.
              </div>
            ) : (
              <div>
                {specialtySummary.map((sp, index) => {
                  const tones = [
                    { bg: '#eaf2ff', color: '#2563eb' },
                    { bg: '#e6f7ee', color: '#16a34a' },
                    { bg: '#f2ebff', color: '#7c3aed' },
                    { bg: '#fff4e5', color: '#d97706' },
                    { bg: '#e0f2fe', color: '#0284c7' },
                  ];
                  const tone = tones[index % tones.length];
                  return (
                    <Link
                      key={sp.id}
                      to="/admin/doctors"
                      className="admin-list-row"
                    >
                      <div className="d-flex align-items-center gap-2 min-w-0">
                        <span
                          className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                          style={{
                            width: 32,
                            height: 32,
                            backgroundColor: tone.bg,
                            color: tone.color,
                          }}
                        >
                          <FiGrid size={14} />
                        </span>
                        <span className="small fw-medium text-truncate">{sp.name}</span>
                      </div>
                      <div className="d-flex align-items-center gap-1 flex-shrink-0 text-muted small">
                        <span>{sp.doctorCount} bác sĩ</span>
                        <FiChevronRight size={14} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Thông báo & Cảnh báo */}
          <div className="admin-card p-3 p-md-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h6 className="fw-bold mb-0 text-dark">Thông báo</h6>
              <Link to="/admin/appointments" className="small fw-medium text-primary">
                Xem tất cả
              </Link>
            </div>

            <div className="d-flex flex-column gap-3">
              {notifications.map((item) => {
                const iconStyle =
                  item.tone === 'danger'
                    ? { bg: '#fee2e2', color: '#dc2626' }
                    : item.tone === 'warning'
                      ? { bg: '#fef3c7', color: '#d97706' }
                      : item.tone === 'success'
                        ? { bg: '#e6f7ee', color: '#16a34a' }
                        : { bg: '#e8f2ff', color: '#2563eb' };
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    className="d-flex align-items-start gap-2 text-decoration-none"
                  >
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0 mt-1"
                      style={{
                        width: 28,
                        height: 28,
                        backgroundColor: iconStyle.bg,
                        color: iconStyle.color,
                        fontSize: 13,
                      }}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="fw-semibold small text-dark">{item.title}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        {item.desc}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
