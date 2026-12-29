import { FiInfo, FiLock, FiShield } from 'react-icons/fi';
import StatusBadge from '../../../components/shared/StatusBadge';
import { AUTH_BACKEND_READY } from '../../../services/authService';
import { ROLES } from '../../../utils/constants';

const ROLE_MATRIX = [
  {
    role: ROLES.ADMIN,
    title: 'Quản trị viên (ADMIN)',
    scope: 'Toàn quyền truy cập tất cả phân hệ Admin, báo cáo, cài đặt và phân quyền.',
    modules: ['Dashboard', 'Bệnh nhân', 'Bác sĩ', 'Chuyên khoa', 'Lịch làm việc', 'Lịch khám', 'Hồ sơ bệnh án', 'Thuốc & Kho', 'Hóa đơn', 'Thanh toán', 'Saga', 'Cài đặt'],
  },
  {
    role: ROLES.RECEPTION,
    title: 'Lễ tân (RECEPTION)',
    scope: 'Tiếp nhận bệnh nhân, quản lý lịch làm việc bác sĩ, xác nhận/hủy lịch khám và theo dõi Saga.',
    modules: ['Dashboard', 'Bệnh nhân', 'Bác sĩ', 'Chuyên khoa', 'Lịch làm việc', 'Lịch khám', 'Saga'],
  },
  {
    role: ROLES.DOCTOR,
    title: 'Bác sĩ (DOCTOR)',
    scope: 'Xem lịch làm việc, tiếp nhận lịch khám, lập hồ sơ bệnh án, ghi chẩn đoán và kê đơn thuốc.',
    modules: ['Dashboard', 'Lịch làm việc', 'Lịch khám', 'Hồ sơ bệnh án'],
  },
  {
    role: ROLES.PHARMACY,
    title: 'Dược sĩ (PHARMACY)',
    scope: 'Quản lý danh mục thuốc, nhập kho, theo dõi tồn kho sắp hết và cấp phát thuốc theo đơn.',
    modules: ['Dashboard', 'Thuốc & Kho dược'],
  },
  {
    role: ROLES.BILLING,
    title: 'Thu ngân / Kế toán (BILLING)',
    scope: 'Lập hóa đơn khám chữa bệnh, bổ sung hạng mục chi phí, thu ngân thanh toán và đối soát Saga.',
    modules: ['Dashboard', 'Hóa đơn', 'Thanh toán', 'Saga'],
  },
];

export default function UserManagement() {
  return (
    <div className="d-flex flex-column gap-4">
      <div className="alert alert-info border-0 shadow-sm rounded-3 d-flex align-items-start gap-3 mb-0">
        <FiInfo size={20} className="mt-1 flex-shrink-0" />
        <div className="small">
          <div className="fw-bold mb-1">
            Trạng thái Backend Auth / User Service:{' '}
            <StatusBadge
              label={AUTH_BACKEND_READY ? 'ĐÃ SẴN SÀNG' : 'CHỜ TRIỂN KHAI BACKEND'}
              variant={AUTH_BACKEND_READY ? 'success' : 'warning'}
            />
          </div>
          <div>
            Backend hiện gồm 5 dịch vụ nghiệp vụ (<code>clinic-service</code>,{' '}
            <code>medical-service</code>, <code>pharmacy-service</code>,{' '}
            <code>billing-service</code>, <code>booking-orchestrator</code>) và chưa có Auth/User
            Service (JWT). Giao diện không tạo dữ liệu giả; ngay khi Backend bổ sung{' '}
            <code>/api/auth/**</code> &amp; <code>/api/users/**</code> qua API Gateway, chỉ cần bật{' '}
            <code>AUTH_BACKEND_READY = true</code> trong <code>authService.js</code> để kích hoạt
            CRUD tài khoản nhân sự.
          </div>
        </div>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="p-3 p-md-4 border-bottom d-flex align-items-center justify-content-between">
          <div>
            <h6 className="fw-bold mb-1 text-dark d-flex align-items-center gap-2">
              <FiShield className="text-primary" />
              Ma trận phân quyền RBAC đã cấu hình trên Admin
            </h6>
            <div className="text-muted small">
              Đã áp dụng trực tiếp trên <code>ProtectedRoute</code> và menu <code>AdminSidebar</code>.
            </div>
          </div>
          <span className="badge text-bg-light border text-muted d-inline-flex align-items-center gap-1">
            <FiLock size={12} /> 5 vai trò nhân sự
          </span>
        </div>

        <div className="table-responsive">
          <table className="table admin-table">
            <thead>
              <tr>
                <th>Vai trò</th>
                <th>Phạm vi nghiệp vụ</th>
                <th>Phân hệ được cấp quyền</th>
              </tr>
            </thead>
            <tbody>
              {ROLE_MATRIX.map((item) => (
                <tr key={item.role}>
                  <td>
                    <div className="fw-semibold text-dark">{item.title}</div>
                    <code className="small text-primary">{item.role}</code>
                  </td>
                  <td className="small text-muted" style={{ maxWidth: 320 }}>
                    {item.scope}
                  </td>
                  <td>
                    <div className="d-flex flex-wrap gap-1">
                      {item.modules.map((mod) => (
                        <span
                          key={mod}
                          className="badge rounded-pill text-bg-light border text-dark fw-normal"
                        >
                          {mod}
                        </span>
                      ))}
                    </div>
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
