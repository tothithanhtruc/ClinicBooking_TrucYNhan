import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Bell, Menu, X, Plus } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', href: '#top' },
  { id: 'specialties', label: 'Chuyên khoa', href: '#specialties' },
  { id: 'doctors', label: 'Đội ngũ bác sĩ', href: '#doctors' },
  { id: 'records', label: 'Hồ sơ sức khỏe', to: '/records' },
  { id: 'news', label: 'Tin tức', href: '#news' },
  { id: 'contact', label: 'Liên hệ', href: '#contact' },
];

export default function Navbar({
  activeTab,
  onSelectTab,
  onFocusSearch,
  onOpenBooking,
  onOpenLogin,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotif, setShowNotif] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <a
          href="#top"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2.5 shrink-0 group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center shadow-sm shadow-teal-500/20">
            <Plus className="w-5 h-5 text-white stroke-[3]" />
          </div>
          <div className="leading-none">
            <span className="block text-[13px] font-extrabold tracking-tight text-slate-800">
              CLINIC
            </span>
            <span className="block text-[11px] font-bold tracking-wider text-teal-600">
              BOOKING
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const className = `relative py-5 text-sm font-medium transition-colors ${
              isActive
                ? 'text-slate-900 font-semibold'
                : 'text-slate-600 hover:text-blue-600'
            }`;

            if (item.to) {
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  onClick={() => onSelectTab(item.id)}
                  className={className}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-900 rounded-full" />
                  )}
                </Link>
              );
            }

            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => onSelectTab(item.id)}
                className={className}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-900 rounded-full" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onFocusSearch}
            title="Tìm kiếm nhanh"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotif((prev) => !prev)}
              title="Thông báo"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer relative"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600" />
            </button>
            {showNotif && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-100 p-3 z-50">
                <p className="text-xs font-semibold text-slate-800 mb-1.5">
                  Thông báo mới
                </p>
                <div className="text-xs text-slate-600 bg-blue-50/70 rounded-lg p-2.5">
                  Các bác sĩ chuyên khoa Tim mạch &amp; Nhi khoa hiện vẫn còn lịch
                  trống trong hôm nay.
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenLogin}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Đăng nhập
          </button>

          <button
            type="button"
            onClick={onOpenBooking}
            className="inline-flex items-center justify-center px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm shadow-blue-600/25 transition-all cursor-pointer tracking-wide"
          >
            ĐẶT LỊCH NGAY
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-slate-100 px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) =>
            item.to ? (
              <Link
                key={item.id}
                to={item.to}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
                className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                  activeTab === item.id
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.id}
                href={item.href}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
                className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                  activeTab === item.id
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </a>
            )
          )}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenLogin();
            }}
            className="w-full mt-2 px-3 py-2 text-sm font-semibold text-slate-700 border border-slate-200 rounded-lg text-center"
          >
            Đăng nhập
          </button>
        </div>
      )}
    </header>
  );
}
