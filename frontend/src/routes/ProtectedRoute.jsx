import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import LoadingSpinner from '../components/common/LoadingSpinner';

/**
 * Bảo vệ tuyến đường theo trạng thái đăng nhập và vai trò.
 *
 * - Khi Backend Auth (JWT) sẵn sàng (isAuthBackendReady = true):
 *   chặn tuyệt đối người dùng chưa đăng nhập hoặc không đủ quyền.
 * - Khi Backend Auth chưa được triển khai (isAuthBackendReady = false):
 *   không tạo token/role giả, tạm cho phép truy cập UI để phát triển & kiểm thử
 *   các giai đoạn giao diện (Giai đoạn 2–5).
 */
export default function ProtectedRoute({ allowedRoles = [] }) {
  const { isAuthenticated, isAuthBackendReady, loading, hasRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner message="Đang xác thực phiên làm việc..." />;
  }

  if (!isAuthBackendReady) {
    return <Outlet />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !hasRole(allowedRoles)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
