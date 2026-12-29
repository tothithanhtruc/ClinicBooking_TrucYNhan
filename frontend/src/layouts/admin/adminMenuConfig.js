import {
  FiActivity,
  FiCalendar,
  FiClock,
  FiCreditCard,
  FiFileText,
  FiGrid,
  FiHome,
  FiPackage,
  FiSettings,
  FiShield,
  FiUserCheck,
  FiUsers,
  FiClipboard,
} from 'react-icons/fi';
import { ROLES, STAFF_ROLES } from '../../utils/constants';

export const ADMIN_MENU_GROUPS = [
  {
    id: 'overview',
    title: 'TỔNG QUAN',
    items: [
      {
        path: '/admin',
        label: 'Dashboard',
        pageTitle: 'Tổng quan phòng khám',
        subtitle: 'Theo dõi hoạt động khám chữa bệnh, kho thuốc và doanh thu thời gian thực',
        icon: FiHome,
        end: true,
        allowedRoles: STAFF_ROLES,
      },
    ],
  },
  {
    id: 'clinic-medical',
    title: 'QUẢN LÝ KHÁM BỆNH',
    items: [
      {
        path: '/admin/patients',
        label: 'Bệnh nhân',
        pageTitle: 'Quản lý bệnh nhân',
        subtitle: 'Tra cứu, tiếp nhận và cập nhật hồ sơ thông tin bệnh nhân',
        icon: FiUsers,
        allowedRoles: [ROLES.ADMIN, ROLES.RECEPTION],
      },
      {
        path: '/admin/doctors',
        label: 'Bác sĩ',
        pageTitle: 'Quản lý đội ngũ bác sĩ',
        subtitle: 'Danh sách bác sĩ, chuyên môn, phí khám và trạng thái công tác',
        icon: FiUserCheck,
        allowedRoles: [ROLES.ADMIN, ROLES.RECEPTION],
      },
      {
        path: '/admin/specialties',
        label: 'Chuyên khoa',
        pageTitle: 'Quản lý chuyên khoa',
        subtitle: 'Danh mục chuyên khoa khám bệnh đang hoạt động tại phòng khám',
        icon: FiGrid,
        allowedRoles: [ROLES.ADMIN, ROLES.RECEPTION],
      },
      {
        path: '/admin/work-schedules',
        label: 'Lịch làm việc',
        pageTitle: 'Lịch làm việc bác sĩ',
        subtitle: 'Phân ca làm việc và quản lý khung giờ (slots) khám bệnh',
        icon: FiClock,
        allowedRoles: [ROLES.ADMIN, ROLES.RECEPTION, ROLES.DOCTOR],
      },
      {
        path: '/admin/appointments',
        label: 'Lịch khám',
        pageTitle: 'Quản lý lịch khám',
        subtitle: 'Xác nhận, tiếp nhận, cập nhật trạng thái và điều phối lịch hẹn',
        icon: FiCalendar,
        allowedRoles: [ROLES.ADMIN, ROLES.RECEPTION, ROLES.DOCTOR],
      },
      {
        path: '/admin/medical-records',
        label: 'Hồ sơ bệnh án',
        pageTitle: 'Hồ sơ bệnh án & Khám bệnh',
        subtitle: 'Khám lâm sàng, chẩn đoán bệnh và kê đơn thuốc cho bệnh nhân',
        icon: FiClipboard,
        allowedRoles: [ROLES.ADMIN, ROLES.DOCTOR],
      },
    ],
  },
  {
    id: 'services',
    title: 'QUẢN LÝ DỊCH VỤ',
    items: [
      {
        path: '/admin/pharmacy',
        label: 'Thuốc và kho thuốc',
        pageTitle: 'Quản lý thuốc & Kho dược',
        subtitle: 'Danh mục thuốc, tồn kho cảnh báo sắp hết và cấp phát theo đơn',
        icon: FiPackage,
        allowedRoles: [ROLES.ADMIN, ROLES.PHARMACY],
      },
      {
        path: '/admin/invoices',
        label: 'Hóa đơn',
        pageTitle: 'Quản lý hóa đơn',
        subtitle: 'Lập hóa đơn khám bệnh, hạng mục dịch vụ và theo dõi công nợ',
        icon: FiFileText,
        allowedRoles: [ROLES.ADMIN, ROLES.BILLING],
      },
      {
        path: '/admin/payments',
        label: 'Thanh toán',
        pageTitle: 'Quản lý thanh toán',
        subtitle: 'Xử lý giao dịch thanh toán hóa đơn và đối soát phương thức thu',
        icon: FiCreditCard,
        allowedRoles: [ROLES.ADMIN, ROLES.BILLING],
      },
    ],
  },
  {
    id: 'system',
    title: 'HỆ THỐNG',
    items: [
      {
        path: '/admin/sagas',
        label: 'Theo dõi Saga',
        pageTitle: 'Theo dõi giao dịch Saga',
        subtitle: 'Giám sát trạng thái điều phối đặt lịch đa dịch vụ từ Booking Orchestrator',
        icon: FiActivity,
        allowedRoles: [ROLES.ADMIN, ROLES.RECEPTION, ROLES.BILLING],
      },
      {
        path: '/admin/users',
        label: 'Tài khoản và phân quyền',
        pageTitle: 'Tài khoản & Phân quyền',
        subtitle: 'Quản lý nhân sự phòng khám và phân quyền theo 5 vai trò hệ thống',
        icon: FiShield,
        allowedRoles: [ROLES.ADMIN],
      },
      {
        path: '/admin/settings',
        label: 'Cài đặt',
        pageTitle: 'Cài đặt hệ thống',
        subtitle: 'Thông tin phòng khám, cấu hình API Gateway và trạng thái Microservices',
        icon: FiSettings,
        allowedRoles: [ROLES.ADMIN],
      },
    ],
  },
];

export function findAdminRouteMeta(pathname) {
  for (const group of ADMIN_MENU_GROUPS) {
    for (const item of group.items) {
      if (item.end && pathname === item.path) {
        return item;
      }
      if (!item.end && (pathname === item.path || pathname.startsWith(`${item.path}/`))) {
        return item;
      }
    }
  }
  return {
    pageTitle: 'Quản trị ClinicBooking',
    subtitle: 'Hệ thống quản lý phòng khám đa chuyên khoa',
  };
}
