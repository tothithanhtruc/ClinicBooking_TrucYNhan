import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  FiBell,
  FiCalendar,
  FiChevronDown,
  FiExternalLink,
  FiLogOut,
  FiMenu,
  FiSearch,
  FiUser,
} from 'react-icons/fi';
import useAuth from '../../hooks/useAuth';
import { findAdminRouteMeta } from './adminMenuConfig';

export default function AdminHeader({
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthBackendReady, logout } = useAuth();
  const meta = findAdminRouteMeta(location.pathname);

  const [todayFormatted] = useState(() =>
    new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date()),
  );

  const displayName = user?.fullName || 'Quản trị hệ thống';
  const displayRole = user?.role || (isAuthBackendReady ? 'STAFF' : 'Chế độ phát triển');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="admin-header">
      <div className="d-flex align-items-center gap-3 min-w-0">
        <button
          type="button"
          className="admin-icon-btn d-lg-none flex-shrink-0"
          onClick={onOpenMobileMenu}
          aria-label="Mở menu"
        >
          <FiMenu size={18} />
        </button>

        <div className="min-w-0">
          <h1 className="admin-header-title text-truncate">{meta.pageTitle}</h1>
          <p className="admin-header-subtitle text-truncate d-none sm-block d-md-block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 gap-md-3 flex-shrink-0">
        <div className="admin-header-pill d-none d-xl-inline-flex">
          <span className="text-muted">Hôm nay:</span>
          <strong>{todayFormatted}</strong>
          <FiCalendar className="text-primary" size={15} />
        </div>

        <div className="admin-header-search">
          <input
            type="text"
            placeholder="Tìm kiếm nhanh..."
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            aria-label="Tìm kiếm trong trang quản trị"
          />
          <FiSearch className="admin-header-search-icon" size={15} />
        </div>

        <div className="dropdown">
          <button
            type="button"
            className="admin-icon-btn"
            data-bs-toggle="dropdown"
            aria-expanded="false"
            aria-label="Thông báo"
          >
            <FiBell size={17} />
            <span className="admin-notify-badge">!</span>
          </button>
          <div className="dropdown-menu dropdown-menu-end shadow-sm border-0 p-3" style={{ width: 290 }}>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="fw-semibold small">Thông báo hệ thống</span>
              <Link to="/admin" className="small text-primary">
                Dashboard
              </Link>
            </div>
            <div className="small text-muted">
              Theo dõi cảnh báo tồn kho thuốc, lịch khám chờ xác nhận và giao dịch Saga trực tiếp tại bảng <strong>Thông báo</strong> trên Dashboard.
            </div>
          </div>
        </div>

        <div className="dropdown">
          <button
            type="button"
            className="admin-user-btn"
            data-bs-toggle="dropdown"
            aria-expanded="false"
          >
            <span className="admin-user-avatar">
              <FiUser size={16} />
            </span>
            <span className="d-none d-sm-inline text-start">
              <span className="d-block lh-1">{displayName}</span>
              <span className="d-block text-muted fw-normal" style={{ fontSize: 11 }}>
                {displayRole}
              </span>
            </span>
            <FiChevronDown size={15} className="text-muted d-none d-sm-inline" />
          </button>

          <ul className="dropdown-menu dropdown-menu-end shadow-sm border-0 mt-2">
            <li>
              <Link className="dropdown-item d-flex align-items-center gap-2 small" to="/">
                <FiExternalLink size={14} />
                Về trang Khách hàng
              </Link>
            </li>
            <li>
              <Link className="dropdown-item d-flex align-items-center gap-2 small" to="/admin/settings">
                <FiUser size={14} />
                Cài đặt hệ thống
              </Link>
            </li>
            <li>
              <hr className="dropdown-divider" />
            </li>
            <li>
              <button
                type="button"
                className="dropdown-item d-flex align-items-center gap-2 small text-danger"
                onClick={handleLogout}
              >
                <FiLogOut size={14} />
                Đăng xuất
              </button>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
}
