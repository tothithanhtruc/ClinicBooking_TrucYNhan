import { useCallback, useEffect, useState } from 'react';
import {
  FiActivity,
  FiCheckCircle,
  FiCpu,
  FiRefreshCw,
  FiServer,
  FiXCircle,
} from 'react-icons/fi';
import apiClient from '../../../services/apiClient';
import clinicService from '../../../services/clinicService';
import medicalService from '../../../services/medicalService';
import pharmacyService from '../../../services/pharmacyService';
import billingService from '../../../services/billingService';
import bookingService from '../../../services/bookingService';
import StatCard from '../../../components/shared/StatCard';
import StatusBadge from '../../../components/shared/StatusBadge';
import { API_BASE_URL } from '../../../utils/constants';

const SERVICE_PROBES = [
  {
    id: 'gateway',
    name: 'API Gateway',
    route: '/actuator/health',
    description: 'Cổng định tuyến trung tâm & cấu hình CORS',
    run: () => apiClient.get('/actuator/health').then((r) => r.data),
    summarize: (res) => `Status: ${res?.status || 'UP'}`,
  },
  {
    id: 'clinic',
    name: 'Clinic Service',
    route: '/api/clinic/specialties',
    description: 'Quản lý bệnh nhân, bác sĩ, chuyên khoa, lịch làm việc & lịch khám',
    run: () => clinicService.getSpecialties(),
    summarize: (res) => (Array.isArray(res) ? `${res.length} chuyên khoa` : 'Kết nối OK'),
  },
  {
    id: 'medical',
    name: 'Medical Service',
    route: '/api/medical/test',
    description: 'Quản lý hồ sơ bệnh án, chẩn đoán ICD-10 & kê đơn thuốc',
    run: () => medicalService.testService(),
    summarize: (res) => res?.message || 'Kết nối OK',
  },
  {
    id: 'pharmacy',
    name: 'Pharmacy Service',
    route: '/api/pharmacy/medicines',
    description: 'Quản lý danh mục thuốc, tồn kho & cấp phát theo đơn',
    run: () => pharmacyService.getMedicines(),
    summarize: (res) => (Array.isArray(res) ? `${res.length} danh mục thuốc` : 'Kết nối OK'),
  },
  {
    id: 'billing',
    name: 'Billing Service',
    route: '/api/billing/invoices',
    description: 'Quản lý hóa đơn khám bệnh & giao dịch thanh toán',
    run: () => billingService.getInvoices(),
    summarize: (res) => (Array.isArray(res) ? `${res.length} hóa đơn` : 'Kết nối OK'),
  },
  {
    id: 'booking',
    name: 'Booking Orchestrator (Saga)',
    route: '/api/booking/sagas',
    description: 'Điều phối Saga đặt lịch đa dịch vụ & hoàn tác tự động',
    run: () => bookingService.getSagas(),
    summarize: (res) => (Array.isArray(res) ? `${res.length} giao dịch Saga` : 'Kết nối OK'),
  },
];

export default function SystemSettings() {
  const [results, setResults] = useState([]);
  const [checking, setChecking] = useState(true);
  const [lastChecked, setLastChecked] = useState(null);

  const runHealthChecks = useCallback(async () => {
    setChecking(true);
    const evaluated = await Promise.all(
      SERVICE_PROBES.map(async (probe) => {
        const started = performance.now();
        try {
          const payload = await probe.run();
          const latencyMs = Math.round(performance.now() - started);
          return {
            ...probe,
            online: true,
            latencyMs,
            detail: probe.summarize(payload),
          };
        } catch (err) {
          const latencyMs = Math.round(performance.now() - started);
          return {
            ...probe,
            online: false,
            latencyMs,
            detail: err?.message || `Lỗi kết nối (HTTP ${err?.status || 0})`,
          };
        }
      }),
    );
    const anyApiRouteOnline = evaluated.some((r) => r.id !== 'gateway' && r.online);
    const normalized = evaluated.map((r) => {
      if (r.id === 'gateway' && !r.online && anyApiRouteOnline) {
        return {
          ...r,
          online: true,
          detail: 'Định tuyến /api/** hoạt động (khởi động lại Gateway nếu cần bật CORS cho /actuator/health)',
        };
      }
      return r;
    });
    setResults(normalized);
    setLastChecked(new Date());
    setChecking(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      runHealthChecks();
    }, 0);
    return () => clearTimeout(timer);
  }, [runHealthChecks]);

  const onlineCount = results.filter((r) => r.online).length;
  const offlineCount = results.length - onlineCount;
  const avgLatency =
    results.length > 0
      ? Math.round(results.reduce((s, r) => s + r.latencyMs, 0) / results.length)
      : 0;

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiServer />}
            tone="blue"
            label="Tổng dịch vụ giám sát"
            value={SERVICE_PROBES.length}
            subText="Gateway + 5 Microservices"
            subMuted
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiCheckCircle />}
            tone="green"
            label="Đang hoạt động"
            value={onlineCount}
            subText="Phản hồi HTTP 200"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiXCircle />}
            tone="amber"
            label="Chưa phản hồi"
            value={offlineCount}
            subText={offlineCount === 0 ? 'Toàn hệ thống ổn định' : 'Kiểm tra Eureka / Service'}
            subMuted={offlineCount === 0}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            icon={<FiActivity />}
            tone="purple"
            label="Độ trễ trung bình"
            value={`${avgLatency} ms`}
            subText={lastChecked ? `Kiểm tra lúc ${lastChecked.toLocaleTimeString('vi-VN')}` : '—'}
            subMuted
          />
        </div>
      </div>

      {/* Thông tin cấu hình API Gateway */}
      <div className="admin-card p-3 p-md-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h6 className="fw-bold mb-1 text-dark d-flex align-items-center gap-2">
              <FiCpu className="text-primary" />
              Cấu hình kết nối API Gateway
            </h6>
            <div className="text-muted small">
              Mọi yêu cầu từ giao diện Admin đều đi tập trung qua API Gateway, không gọi trực tiếp
              từng Microservice.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-primary fw-medium d-inline-flex align-items-center gap-1"
            onClick={runHealthChecks}
            disabled={checking}
          >
            <FiRefreshCw size={14} className={checking ? 'spin' : ''} />
            {checking ? 'Đang kiểm tra...' : 'Kiểm tra lại kết nối'}
          </button>
        </div>

        <div className="row g-3 small">
          <div className="col-md-6">
            <div className="p-3 bg-light rounded-3 border">
              <div className="text-muted">VITE_API_BASE_URL đang sử dụng</div>
              <div className="fw-bold font-monospace text-primary mt-1">{API_BASE_URL}</div>
            </div>
          </div>
          <div className="col-md-6">
            <div className="p-3 bg-light rounded-3 border">
              <div className="text-muted">Cổng triển khai tham chiếu</div>
              <div className="mt-1">
                Local Gateway: <code>http://localhost:8080</code> · Docker Compose:{' '}
                <code>http://localhost:8082</code>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bảng trạng thái Microservices */}
      <div className="admin-card overflow-hidden">
        <div className="p-3 p-md-4 border-bottom">
          <h6 className="fw-bold mb-0 text-dark">Trạng thái kết nối các Microservices</h6>
        </div>

        <div className="table-responsive">
          <table className="table admin-table">
            <thead>
              <tr>
                <th>Dịch vụ</th>
                <th>Endpoint kiểm tra</th>
                <th>Trạng thái</th>
                <th>Độ trễ</th>
                <th>Chi tiết phản hồi</th>
              </tr>
            </thead>
            <tbody>
              {results.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="fw-semibold text-dark">{item.name}</div>
                    <div className="text-muted small">{item.description}</div>
                  </td>
                  <td>
                    <code className="small">{item.route}</code>
                  </td>
                  <td>
                    <StatusBadge
                      label={item.online ? 'ONLINE' : 'OFFLINE'}
                      variant={item.online ? 'success' : 'danger'}
                    />
                  </td>
                  <td className="fw-medium">{item.latencyMs} ms</td>
                  <td className={`small ${item.online ? 'text-muted' : 'text-danger'}`}>
                    {item.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
