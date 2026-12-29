export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export const AUTH_STORAGE_KEYS = {
  TOKEN: 'clinicbooking_access_token',
  USER: 'clinicbooking_current_user',
};

export const ROLES = {
  ADMIN: 'ADMIN',
  RECEPTION: 'RECEPTION',
  DOCTOR: 'DOCTOR',
  PHARMACY: 'PHARMACY',
  BILLING: 'BILLING',
  CUSTOMER: 'CUSTOMER',
};

export const STAFF_ROLES = [
  ROLES.ADMIN,
  ROLES.RECEPTION,
  ROLES.DOCTOR,
  ROLES.PHARMACY,
  ROLES.BILLING,
];

export const ROLE_HOME_ROUTE = {
  [ROLES.ADMIN]: '/admin',
  [ROLES.RECEPTION]: '/admin/appointments',
  [ROLES.DOCTOR]: '/admin/examination',
  [ROLES.PHARMACY]: '/admin/medicines',
  [ROLES.BILLING]: '/admin/invoices',
  [ROLES.CUSTOMER]: '/',
};

// Khớp chính xác enum AppointmentStatus trong clinic-service
export const APPOINTMENT_STATUS = {
  PENDING: { label: 'Chờ xác nhận', badge: 'warning' },
  CONFIRMED: { label: 'Đã xác nhận', badge: 'primary' },
  COMPLETED: { label: 'Đã hoàn thành', badge: 'success' },
  CANCELLED: { label: 'Đã hủy', badge: 'danger' },
};

// Khớp chính xác enum InvoiceStatus trong billing-service
export const INVOICE_STATUS = {
  UNPAID: { label: 'Chưa thanh toán', badge: 'warning' },
  PARTIALLY_PAID: { label: 'Thanh toán một phần', badge: 'info' },
  PAID: { label: 'Đã thanh toán', badge: 'success' },
  CANCELLED: { label: 'Đã hủy', badge: 'danger' },
};

// Khớp chính xác enum PaymentStatus trong billing-service
export const PAYMENT_STATUS = {
  PENDING: { label: 'Đang xử lý', badge: 'warning' },
  SUCCESS: { label: 'Thành công', badge: 'success' },
  FAILED: { label: 'Thất bại', badge: 'danger' },
  REFUNDED: { label: 'Đã hoàn tiền', badge: 'secondary' },
};

// Khớp chính xác enum SagaStatus trong booking-orchestrator
export const SAGA_STATUS = {
  STARTED: { label: 'Khởi tạo', badge: 'secondary' },
  VALIDATING: { label: 'Đang kiểm tra', badge: 'info' },
  CREATING_APPOINTMENT: { label: 'Đang tạo lịch khám', badge: 'info' },
  CREATING_INVOICE: { label: 'Đang tạo hóa đơn', badge: 'info' },
  PROCESSING_PAYMENT: { label: 'Đang xử lý thanh toán', badge: 'warning' },
  CONFIRMING_APPOINTMENT: { label: 'Đang xác nhận lịch', badge: 'primary' },
  COMPLETED: { label: 'Hoàn tất', badge: 'success' },
  COMPENSATING: { label: 'Đang hoàn tác', badge: 'warning' },
  FAILED: { label: 'Thất bại', badge: 'danger' },
};

// Khớp trạng thái đơn thuốc trong medical-service (PrescriptionService)
export const PRESCRIPTION_STATUS = {
  PENDING: { label: 'Chờ cấp phát', badge: 'warning' },
  DISPENSED: { label: 'Đã cấp phát', badge: 'success' },
  CANCELLED: { label: 'Đã hủy', badge: 'danger' },
};

// Trạng thái hồ sơ bệnh án trong medical-service
export const MEDICAL_RECORD_STATUS = {
  IN_PROGRESS: { label: 'Đang khám', badge: 'primary' },
  COMPLETED: { label: 'Hoàn thành', badge: 'success' },
};

// Trạng thái thuốc trong pharmacy-service
export const MEDICINE_STATUS = {
  ACTIVE: { label: 'Đang kinh doanh', badge: 'success' },
  INACTIVE: { label: 'Ngừng kinh doanh', badge: 'secondary' },
};

// Phương thức thanh toán phổ biến (billing-service / booking-orchestrator)
export const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Tiền mặt (CASH)' },
  { value: 'BANK_TRANSFER', label: 'Chuyển khoản (BANK_TRANSFER)' },
  { value: 'CARD', label: 'Thẻ ngân hàng (CARD)' },
  { value: 'MOMO', label: 'Ví MoMo (MOMO)' },
  { value: 'VNPAY', label: 'VNPay (VNPAY)' },
];

// Loại hạng mục hóa đơn trong billing-service
export const INVOICE_ITEM_TYPES = [
  { value: 'CONSULTATION', label: 'Phí khám bệnh' },
  { value: 'MEDICINE', label: 'Thuốc điều trị' },
  { value: 'LAB_TEST', label: 'Xét nghiệm / Cận lâm sàng' },
  { value: 'PROCEDURE', label: 'Thủ thuật y tế' },
  { value: 'OTHER', label: 'Dịch vụ khác' },
];
