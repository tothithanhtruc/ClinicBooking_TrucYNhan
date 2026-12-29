import { FiAlertTriangle, FiRefreshCw } from 'react-icons/fi';

export default function ErrorState({
  title = 'Không thể tải dữ liệu',
  message = 'Đã xảy ra lỗi khi kết nối đến máy chủ.',
  onRetry,
}) {
  return (
    <div className="cb-card p-4 text-center my-3">
      <div className="text-danger mb-2">
        <FiAlertTriangle size={36} />
      </div>
      <h5 className="fw-semibold mb-1">{title}</h5>
      <p className="text-muted small mb-3">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-outline-primary btn-sm" onClick={onRetry}>
          <FiRefreshCw className="me-1" />
          Thử lại
        </button>
      )}
    </div>
  );
}
