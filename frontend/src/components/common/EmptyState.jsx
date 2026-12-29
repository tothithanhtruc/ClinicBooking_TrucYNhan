import { FiInbox } from 'react-icons/fi';

export default function EmptyState({
  title = 'Chưa có dữ liệu',
  description = 'Hiện tại chưa có bản ghi nào phù hợp.',
  action,
}) {
  return (
    <div className="cb-card p-5 text-center my-3">
      <div className="text-primary opacity-50 mb-3">
        <FiInbox size={42} />
      </div>
      <h5 className="fw-semibold mb-1">{title}</h5>
      <p className="text-muted small mb-3">{description}</p>
      {action}
    </div>
  );
}
