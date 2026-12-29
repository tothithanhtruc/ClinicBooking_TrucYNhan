import React from 'react';
import { Search, MapPin, Calendar } from 'lucide-react';
import { CLINIC_BRANCHES } from '../data/mockData';

export default function HeroSection({
  searchInputRef,
  keyword,
  onKeywordChange,
  branch,
  onBranchChange,
  selectedDate,
  onDateChange,
  onSearchSubmit,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <section id="top" className="hero-gradient pt-10 pb-12 sm:pt-14 sm:pb-14 border-b border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="text-center max-w-3xl mx-auto mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-[#111E38] tracking-tight uppercase leading-snug">
            ĐẶT LỊCH KHÁM BỆNH NHANH CHÓNG &amp; DỄ DÀNG
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600 font-normal">
            Kết nối trực tiếp với hơn 200+ bác sĩ giỏi, phòng khám đa khoa uy tín
          </p>
        </div>

        {/* Search Bar Card */}
        <form
          onSubmit={handleSubmit}
          className="max-w-5xl mx-auto bg-white rounded-2xl shadow-lg shadow-slate-200/70 border border-slate-100 p-2.5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-2.5 lg:gap-0 items-center">
            {/* Keyword input */}
            <div className="md:col-span-2 lg:col-span-5 relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={keyword}
                onChange={(e) => onKeywordChange(e.target.value)}
                placeholder="Tìm bác sĩ, chuyên khoa, triệu chứng..."
                className="w-full pl-10 pr-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 bg-slate-50/70 lg:bg-transparent rounded-xl border border-slate-200/80 lg:border-0 lg:border-r lg:border-slate-200 lg:rounded-none focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {/* Branch select */}
            <div className="lg:col-span-3 relative flex items-center">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <select
                value={branch}
                onChange={(e) => onBranchChange(e.target.value)}
                className="w-full pl-9 pr-6 py-2.5 text-sm text-slate-700 bg-slate-50/70 lg:bg-transparent rounded-xl border border-slate-200/80 lg:border-0 lg:border-r lg:border-slate-200 lg:rounded-none focus:outline-none appearance-none cursor-pointer truncate"
              >
                <option value="">Chọn cơ sở / Chi nhánh</option>
                {CLINIC_BRANCHES.slice(1).map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Date picker */}
            <div className="lg:col-span-2 relative flex items-center">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => onDateChange(e.target.value)}
                aria-label="Chọn ngày khám"
                className="w-full pl-9 pr-2 py-2.5 text-sm text-slate-700 bg-slate-50/70 lg:bg-transparent rounded-xl border border-slate-200/80 lg:border-0 focus:outline-none cursor-pointer"
              />
            </div>

            {/* Submit CTA */}
            <div className="md:col-span-2 lg:col-span-2 lg:pl-2">
              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm shadow-blue-600/25 transition-all cursor-pointer whitespace-nowrap"
              >
                Tìm kiếm nhanh
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
