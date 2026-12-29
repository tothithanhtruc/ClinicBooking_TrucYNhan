import axios from 'axios';
import { API_BASE_URL, AUTH_STORAGE_KEYS } from '../utils/constants';

/**
 * Axios instance dùng chung — mọi request đều đi qua API Gateway.
 * Không gọi trực tiếp từng Microservice.
 */
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Chuẩn hóa lỗi trả về từ Spring Boot GlobalExceptionHandler (ErrorResponse):
 * { timestamp, status, error, message, path, fieldErrors }
 */
export function extractApiError(error) {
  if (!error) {
    return {
      status: 0,
      message: 'Đã xảy ra lỗi không xác định.',
      fieldErrors: null,
    };
  }

  if (error.response) {
    const { status, data } = error.response;
    const message =
      data?.message ||
      data?.error ||
      `Yêu cầu thất bại với mã lỗi HTTP ${status}.`;
    return {
      status,
      message,
      fieldErrors: data?.fieldErrors || null,
      raw: data,
    };
  }

  if (error.request) {
    return {
      status: 0,
      message:
        'Không thể kết nối đến API Gateway. Vui lòng kiểm tra Backend đã khởi chạy chưa.',
      fieldErrors: null,
    };
  }

  return {
    status: 0,
    message: error.message || 'Lỗi cấu hình yêu cầu API.',
    fieldErrors: null,
  };
}

// Request interceptor: tự động đính kèm JWT Bearer token nếu có
apiClient.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem(AUTH_STORAGE_KEYS.TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor: xử lý tập trung lỗi 401, 403 và chuẩn hóa lỗi
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

    if (status === 401) {
      sessionStorage.removeItem(AUTH_STORAGE_KEYS.TOKEN);
      sessionStorage.removeItem(AUTH_STORAGE_KEYS.USER);
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    } else if (status === 403) {
      window.dispatchEvent(new CustomEvent('auth:forbidden'));
    }

    const normalizedError = extractApiError(error);
    return Promise.reject(normalizedError);
  },
);

export default apiClient;
