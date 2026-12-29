import { FiLayers, FiServer } from 'react-icons/fi';
import { API_BASE_URL } from '../../utils/constants';

export default function AdminModulePlaceholder({
  title,
  stageLabel,
  description,
  endpoints = [],
}) {
  return (
    <div className="admin-card p-4 p-md-5">
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
        <span className="admin-pill primary">
          <FiLayers size={13} />
          {stageLabel}
        </span>
        <span className="text-muted small">
          <FiServer className="me-1" />
          Gateway: <code>{API_BASE_URL}</code>
        </span>
      </div>

      <h4 className="fw-bold mb-2">{title}</h4>
      <p className="text-muted mb-4">{description}</p>

      {endpoints.length > 0 && (
        <div className="border rounded-3 p-3 bg-light">
          <div className="fw-semibold small mb-2">API Backend sẽ tích hợp:</div>
          <ul className="mb-0 small text-secondary ps-3">
            {endpoints.map((ep) => (
              <li key={ep} className="mb-1">
                <code>{ep}</code>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
