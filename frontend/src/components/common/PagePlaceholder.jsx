import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiActivity, FiCheckCircle, FiLayers, FiServer, FiXCircle } from 'react-icons/fi';
import clinicService from '../../services/clinicService';
import { API_BASE_URL } from '../../utils/constants';

export default function PagePlaceholder({
  title,
  stageLabel,
  description,
  showGatewayCheck = false,
}) {
  const [checking, setChecking] = useState(false);
  const [gatewayStatus, setGatewayStatus] = useState(null);

  const handleCheckGateway = async () => {
    setChecking(true);
    setGatewayStatus(null);
    try {
      const specialties = await clinicService.getSpecialties();
      setGatewayStatus({
        ok: true,
        message: `Kết nối thành công tới API Gateway (${API_BASE_URL}). Nhận được ${specialties.length} chuyên khoa từ clinic-service.`,
      });
    } catch (err) {
      setGatewayStatus({
        ok: false,
        message: err?.message || 'Không thể kết nối API Gateway.',
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-4">
      <div className="cb-card p-4 p-md-5 w-100" style={{ maxWidth: 720 }}>
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <span className="badge cb-badge-soft-primary px-3 py-2 rounded-pill">
            <FiLayers className="me-1" />
            {stageLabel}
          </span>
          <span className="text-muted small">
            <FiServer className="me-1" />
            Gateway: <code>{API_BASE_URL}</code>
          </span>
        </div>

        <h2 className="cb-page-title mb-2">{title}</h2>
        <p className="text-muted mb-4">{description}</p>

        {showGatewayCheck && (
          <div className="border rounded-3 p-3 bg-light mb-4">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div>
                <div className="fw-semibold small">
                  <FiActivity className="me-1 text-primary" />
                  Kiểm tra nhanh kết nối API Gateway
                </div>
                <div className="text-muted small">
                  Gọi thử <code>GET /api/clinic/specialties</code> thông qua Axios instance
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleCheckGateway}
                disabled={checking}
              >
                {checking ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}
              </button>
            </div>

            {gatewayStatus && (
              <div
                className={`alert ${
                  gatewayStatus.ok ? 'alert-success' : 'alert-warning'
                } mt-3 mb-0 py-2 small d-flex align-items-start gap-2`}
              >
                {gatewayStatus.ok ? (
                  <FiCheckCircle className="mt-1 flex-shrink-0" />
                ) : (
                  <FiXCircle className="mt-1 flex-shrink-0" />
                )}
                <span>{gatewayStatus.message}</span>
              </div>
            )}
          </div>
        )}

        <div className="d-flex flex-wrap gap-2">
          <Link to="/" className="btn btn-outline-primary btn-sm">
            Customer Home (/)
          </Link>
          <Link to="/booking" className="btn btn-outline-primary btn-sm">
            Đặt lịch (/booking)
          </Link>
          <Link to="/login" className="btn btn-outline-secondary btn-sm">
            Đăng nhập (/login)
          </Link>
          <Link to="/admin" className="btn btn-primary btn-sm">
            Admin Dashboard (/admin)
          </Link>
        </div>
      </div>
    </div>
  );
}
