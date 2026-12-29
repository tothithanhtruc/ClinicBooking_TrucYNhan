export default function LoadingSpinner({ message = 'Đang tải dữ liệu...' }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted">
      <div className="spinner-border text-primary mb-3" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
      <p className="mb-0 small">{message}</p>
    </div>
  );
}
