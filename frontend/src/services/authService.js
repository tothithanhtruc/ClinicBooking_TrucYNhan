/**
 * authService.js
 *
 * TRẠNG THÁI BACKEND HIỆN TẠI:
 * Qua kiểm tra toàn bộ source code Backend (api-gateway, eureka-server,
 * clinic-service, medical-service, pharmacy-service, billing-service,
 * booking-orchestrator), hiện CHƯA có Auth Service / User Controller / JWT endpoint.
 *
 * Theo nguyên tắc:
 * - Không tự bịa endpoint chưa tồn tại.
 * - Không tự tạo JWT token giả hoặc lưu dữ liệu người dùng giả vào localStorage thay DB.
 *
 * Khi Backend bổ sung Auth Service & route qua API Gateway (ví dụ /api/auth/**, /api/users/**),
 * sẽ cập nhật trực tiếp các hàm bên dưới trong Giai đoạn 6.
 */

export const AUTH_BACKEND_READY = false;

function buildPendingBackendError(featureName) {
  return {
    status: 501,
    isPendingBackend: true,
    message: `Chức năng "${featureName}" đang chờ Backend hỗ trợ Auth/User Service (JWT).`,
  };
}

const authService = {
  async login() {
    return Promise.reject(buildPendingBackendError('Đăng nhập (JWT)'));
  },

  async register() {
    return Promise.reject(buildPendingBackendError('Đăng ký tài khoản'));
  },

  async getCurrentUser() {
    return Promise.reject(buildPendingBackendError('Lấy thông tin tài khoản hiện tại'));
  },

  async changePassword() {
    return Promise.reject(buildPendingBackendError('Đổi mật khẩu'));
  },

  async getUsers() {
    return Promise.reject(buildPendingBackendError('Quản lý danh sách tài khoản'));
  },

  async createUser() {
    return Promise.reject(buildPendingBackendError('Tạo tài khoản nhân viên'));
  },

  async updateUser() {
    return Promise.reject(buildPendingBackendError('Cập nhật tài khoản & phân quyền'));
  },
};

export default authService;
