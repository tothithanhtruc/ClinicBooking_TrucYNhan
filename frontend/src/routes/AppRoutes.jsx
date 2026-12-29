import { Navigate, Route, Routes } from 'react-router-dom';
import PagePlaceholder from '../components/common/PagePlaceholder';
import AdminLayout from '../layouts/admin/AdminLayout';
import Dashboard from '../pages/admin/Dashboard';
import PatientManagement from '../pages/admin/clinic/PatientManagement';
import DoctorManagement from '../pages/admin/clinic/DoctorManagement';
import SpecialtyManagement from '../pages/admin/clinic/SpecialtyManagement';
import WorkScheduleManagement from '../pages/admin/clinic/WorkScheduleManagement';
import AppointmentManagement from '../pages/admin/clinic/AppointmentManagement';
import MedicalRecordManagement from '../pages/admin/medical/MedicalRecordManagement';
import PharmacyManagement from '../pages/admin/pharmacy/PharmacyManagement';
import InvoiceManagement from '../pages/admin/billing/InvoiceManagement';
import PaymentManagement from '../pages/admin/billing/PaymentManagement';
import SagaMonitoring from '../pages/admin/system/SagaMonitoring';
import SystemSettings from '../pages/admin/system/SystemSettings';
import UserManagement from '../pages/admin/users/UserManagement';
import ProtectedRoute from './ProtectedRoute';
import { ROLES, STAFF_ROLES } from '../utils/constants';

export default function AppRoutes() {
  return (
    <Routes>
      {/* ===== CUSTOMER PUBLIC ROUTES ===== */}
      <Route
        path="/"
        element={
          <PagePlaceholder
            title="ClinicBooking — Trang chủ Khách hàng"
            stageLabel="Giai đoạn 2 — Customer"
            description="Giao diện Admin đã sẵn sàng tại /admin. Giao diện Customer Layout & Trang chủ sẽ được triển khai ở Giai đoạn tiếp theo."
            showGatewayCheck
          />
        }
      />
      <Route
        path="/about"
        element={
          <PagePlaceholder
            title="Giới thiệu phòng khám"
            stageLabel="Giai đoạn 2 — Customer"
            description="Trang giới thiệu phòng khám, sứ mệnh, tầm nhìn và đội ngũ y bác sĩ."
          />
        }
      />
      <Route
        path="/specialties"
        element={
          <PagePlaceholder
            title="Danh sách chuyên khoa"
            stageLabel="Giai đoạn 2 — Customer"
            description="Hiển thị các chuyên khoa từ GET /api/clinic/specialties."
          />
        }
      />
      <Route
        path="/doctors"
        element={
          <PagePlaceholder
            title="Đội ngũ bác sĩ"
            stageLabel="Giai đoạn 2 — Customer"
            description="Hiển thị danh sách bác sĩ và lịch làm việc từ Clinic Service."
          />
        }
      />

      {/* ===== CUSTOMER WORKFLOW ROUTES ===== */}
      <Route
        path="/booking"
        element={
          <PagePlaceholder
            title="Đặt lịch khám bệnh"
            stageLabel="Giai đoạn 3 — Customer"
            description="Đặt lịch theo chuyên khoa, bác sĩ, ngày khám và khung giờ (WorkSchedule Slots / Booking Saga)."
          />
        }
      />
      <Route
        path="/my-appointments"
        element={
          <PagePlaceholder
            title="Lịch khám của tôi"
            stageLabel="Giai đoạn 3 — Customer"
            description="Tra cứu, xem chi tiết và hủy lịch khám qua Clinic Service."
          />
        }
      />
      <Route
        path="/medical-history"
        element={
          <PagePlaceholder
            title="Lịch sử khám bệnh"
            stageLabel="Giai đoạn 3 — Customer"
            description="Xem hồ sơ khám, chẩn đoán và đơn thuốc qua Medical Service."
          />
        }
      />
      <Route
        path="/my-invoices"
        element={
          <PagePlaceholder
            title="Hóa đơn của tôi"
            stageLabel="Giai đoạn 3 — Customer"
            description="Xem chi tiết hóa đơn và trạng thái thanh toán qua Billing Service."
          />
        }
      />
      <Route
        path="/profile"
        element={
          <PagePlaceholder
            title="Thông tin cá nhân"
            stageLabel="Giai đoạn 3 — Customer"
            description="Xem và cập nhật thông tin bệnh nhân (đổi mật khẩu chờ Backend Auth)."
          />
        }
      />

      {/* ===== AUTH ROUTES ===== */}
      <Route
        path="/login"
        element={
          <PagePlaceholder
            title="Đăng nhập hệ thống"
            stageLabel="Giai đoạn 3 & 6 — Auth"
            description="Giao diện đăng nhập sẽ xây dựng ở Giai đoạn 3 và kết nối JWT khi Backend hỗ trợ."
          />
        }
      />
      <Route
        path="/register"
        element={
          <PagePlaceholder
            title="Đăng ký tài khoản"
            stageLabel="Giai đoạn 3 & 6 — Auth"
            description="Giao diện đăng ký tài khoản bệnh nhân."
          />
        }
      />
      <Route
        path="/unauthorized"
        element={
          <PagePlaceholder
            title="403 — Không có quyền truy cập"
            stageLabel="Phân quyền RBAC"
            description="Tài khoản hiện tại không có quyền truy cập vào chức năng này."
          />
        }
      />

      {/* ===== ADMIN & STAFF ROUTES (Sidebar + Header Layout) ===== */}
      <Route element={<ProtectedRoute allowedRoles={STAFF_ROLES} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />

          {/* QUẢN LÝ KHÁM BỆNH */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.RECEPTION]} />}>
            <Route path="patients" element={<PatientManagement />} />
            <Route path="doctors" element={<DoctorManagement />} />
            <Route path="specialties" element={<SpecialtyManagement />} />
          </Route>

          <Route
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.RECEPTION, ROLES.DOCTOR]} />
            }
          >
            <Route path="work-schedules" element={<WorkScheduleManagement />} />
            <Route path="appointments" element={<AppointmentManagement />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.DOCTOR]} />}>
            <Route path="medical-records" element={<MedicalRecordManagement />} />
            <Route path="examination" element={<Navigate to="/admin/medical-records" replace />} />
            <Route path="prescriptions" element={<Navigate to="/admin/medical-records" replace />} />
          </Route>

          {/* QUẢN LÝ DỊCH VỤ */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.PHARMACY]} />}>
            <Route path="pharmacy" element={<PharmacyManagement />} />
            <Route path="medicines" element={<Navigate to="/admin/pharmacy" replace />} />
            <Route path="inventory" element={<Navigate to="/admin/pharmacy" replace />} />
            <Route path="medicine-sales" element={<Navigate to="/admin/pharmacy" replace />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.BILLING]} />}>
            <Route path="invoices" element={<InvoiceManagement />} />
            <Route path="payments" element={<PaymentManagement />} />
          </Route>

          {/* HỆ THỐNG */}
          <Route
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.RECEPTION, ROLES.BILLING]} />
            }
          >
            <Route path="sagas" element={<SagaMonitoring />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route path="users" element={<UserManagement />} />
            <Route path="settings" element={<SystemSettings />} />
          </Route>
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
