import { NavLink } from 'react-router-dom';
import { FiChevronLeft, FiChevronRight, FiHeart, FiX } from 'react-icons/fi';
import useAuth from '../../hooks/useAuth';
import { ADMIN_MENU_GROUPS } from './adminMenuConfig';

export default function AdminSidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}) {
  const { isAuthBackendReady, hasRole } = useAuth();

  const visibleGroups = ADMIN_MENU_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !isAuthBackendReady || hasRole(item.allowedRoles),
    ),
  })).filter((group) => group.items.length > 0);

  return (
    <>
      <div
        className={`admin-sidebar-backdrop ${mobileOpen ? 'show' : ''}`}
        onClick={onCloseMobile}
        role="presentation"
      />

      <aside
        className={`admin-sidebar ${collapsed ? 'collapsed' : ''} ${
          mobileOpen ? 'mobile-open' : ''
        }`}
      >
        <div className="admin-sidebar-brand">
          <NavLink to="/admin" className="admin-brand-link" onClick={onCloseMobile}>
            <span className="admin-brand-icon">
              <FiHeart size={17} />
            </span>
            {!collapsed && <span>CLINIC BOOKING</span>}
          </NavLink>

          <button
            type="button"
            className="btn btn-sm btn-link text-secondary p-1 d-lg-none"
            onClick={onCloseMobile}
            aria-label="Đóng menu"
          >
            <FiX size={20} />
          </button>
        </div>

        <nav className="admin-sidebar-nav" aria-label="Menu quản trị">
          {visibleGroups.map((group) => (
            <div key={group.id} className="admin-nav-group">
              <div className="admin-nav-group-title" title={group.title}>
                {collapsed ? '•••' : group.title}
              </div>

              {group.items.map((item) => {
                const IconComponent = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end}
                    title={collapsed ? item.label : undefined}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      `admin-nav-item ${isActive ? 'active' : ''}`
                    }
                  >
                    <span className="admin-nav-icon">
                      <IconComponent />
                    </span>
                    {!collapsed && <span className="text-truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer d-none d-lg-block">
          <button
            type="button"
            className="admin-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
          >
            {collapsed ? <FiChevronRight size={17} /> : <FiChevronLeft size={17} />}
            {!collapsed && <span>Thu gọn</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
