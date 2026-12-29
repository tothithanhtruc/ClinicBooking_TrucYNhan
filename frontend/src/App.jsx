import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import FeaturedSpecialties from './components/FeaturedSpecialties';
import FeaturedDoctors from './components/FeaturedDoctors';
import FloatingBookingWidget from './components/FloatingBookingWidget';
import BookingModal from './components/BookingModal';
import { getDoctors, getSpecialties } from './services/clinicApi';
import { MOCK_DOCTORS, MOCK_SPECIALTIES } from './data/mockData';
import { X } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [specialties, setSpecialties] = useState(MOCK_SPECIALTIES);
  const [doctors, setDoctors] = useState(MOCK_DOCTORS);

  // Filters
  const [keyword, setKeyword] = useState('');
  const [branch, setBranch] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSpecialtyId, setSelectedSpecialtyId] = useState(null);
  const [showAllDoctors, setShowAllDoctors] = useState(false);

  // Modals & API status
  const [bookingModal, setBookingModal] = useState({ open: false, doctor: null });
  const [loginOpen, setLoginOpen] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);
  const [isEmptyDb, setIsEmptyDb] = useState(false);

  const searchInputRef = useRef(null);

  useEffect(() => {
    Promise.all([getSpecialties(), getDoctors()]).then(([specRes, docRes]) => {
      setSpecialties(specRes.data);
      setDoctors(docRes.data);
      setApiConnected(Boolean(specRes.fromApi || docRes.fromApi));
      setIsEmptyDb(Boolean(specRes.isEmptyDb && docRes.isEmptyDb));
    });
  }, []);

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doc) => {
      if (selectedSpecialtyId && doc.specialtyId !== Number(selectedSpecialtyId)) {
        return false;
      }
      if (branch && doc.branch && doc.branch !== branch) {
        return false;
      }
      if (keyword.trim()) {
        const q = keyword.trim().toLowerCase();
        const matchName = doc.fullName?.toLowerCase().includes(q);
        const matchSpec = doc.specialtyName?.toLowerCase().includes(q);
        const matchBio = doc.bio?.toLowerCase().includes(q);
        if (!matchName && !matchSpec && !matchBio) return false;
      }
      return true;
    });
  }, [doctors, selectedSpecialtyId, branch, keyword]);

  const activeFilterLabel = useMemo(() => {
    if (selectedSpecialtyId) {
      const sp = specialties.find((s) => s.id === selectedSpecialtyId);
      return sp ? `Chuyên khoa: ${sp.name}` : null;
    }
    if (keyword.trim()) return `Tìm kiếm: "${keyword.trim()}"`;
    if (branch) return branch;
    return null;
  }, [selectedSpecialtyId, specialties, keyword, branch]);

  const handleClearFilter = () => {
    setSelectedSpecialtyId(null);
    setKeyword('');
    setBranch('');
  };

  const handleFocusSearch = () => {
    searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => searchInputRef.current?.focus(), 250);
  };

  const handleSearchSubmit = () => {
    setShowAllDoctors(true);
    document.getElementById('doctors')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onFocusSearch={handleFocusSearch}
        onOpenBooking={() => setBookingModal({ open: true, doctor: doctors[0] || null })}
        onOpenLogin={() => setLoginOpen(true)}
      />

      <main className="flex-1">
        <HeroSection
          searchInputRef={searchInputRef}
          keyword={keyword}
          onKeywordChange={setKeyword}
          branch={branch}
          onBranchChange={setBranch}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          onSearchSubmit={handleSearchSubmit}
        />

        <FeaturedSpecialties
          specialties={specialties}
          selectedSpecialtyId={selectedSpecialtyId}
          onSelectSpecialty={(id) => {
            setSelectedSpecialtyId(id);
            if (id) setShowAllDoctors(true);
          }}
        />

        <FeaturedDoctors
          doctors={filteredDoctors}
          showAll={showAllDoctors}
          onToggleShowAll={() => setShowAllDoctors((prev) => !prev)}
          onBookDoctor={(doc) => setBookingModal({ open: true, doctor: doc })}
          activeFilterLabel={activeFilterLabel}
          onClearFilter={handleClearFilter}
        />
      </main>

      <footer id="contact" className="bg-white border-t border-slate-200/80 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <p>© 2026 Clinic Booking. Hệ thống đặt lịch khám bệnh trực tuyến.</p>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                apiConnected
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  apiConnected ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
              {apiConnected
                ? isEmptyDb
                  ? 'API: Đã kết nối (DB chưa có dữ liệu)'
                  : 'API: Đã kết nối'
                : 'API: Chế độ xem trước'}
            </span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#specialties" className="hover:text-blue-600">Chuyên khoa</a>
            <a href="#doctors" className="hover:text-blue-600">Đội ngũ bác sĩ</a>
            <span>Hotline: 1900 1234</span>
          </div>
        </div>
      </footer>

      <FloatingBookingWidget
        featuredDoctor={doctors[0]}
        onQuickBook={(doc) => setBookingModal({ open: true, doctor: doc })}
      />

      <BookingModal
        isOpen={bookingModal.open}
        doctor={bookingModal.doctor}
        doctors={doctors}
        initialDate={selectedDate}
        onClose={() => setBookingModal({ open: false, doctor: null })}
      />

      {/* Simple Login Modal */}
      {loginOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-sm p-6 relative">
            <button
              type="button"
              onClick={() => setLoginOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Đăng nhập</h3>
            <p className="text-xs text-slate-500 mb-4">
              Đăng nhập để quản lý lịch hẹn và hồ sơ sức khỏe của bạn.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setLoginOpen(false);
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                placeholder="Số điện thoại hoặc Email"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <input
                type="password"
                required
                placeholder="Mật khẩu"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
              >
                Đăng nhập
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
