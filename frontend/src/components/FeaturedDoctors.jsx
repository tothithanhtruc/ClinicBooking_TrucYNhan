import React from 'react';
import { ArrowRight } from 'lucide-react';

function formatVND(amount) {
  const num = Number(amount || 150000);
  return `${num.toLocaleString('vi-VN')}đ`;
}

export default function FeaturedDoctors({
  doctors,
  showAll,
  onToggleShowAll,
  onBookDoctor,
  activeFilterLabel,
  onClearFilter,
}) {
  const displayedDoctors = showAll ? doctors : doctors.slice(0, 3);

  return (
    <section id="doctors" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-xl sm:text-2xl font-bold text-[#111E38] tracking-tight">
            Đội Ngũ Bác Sĩ Tiêu Biểu
          </h2>
          {activeFilterLabel && (
            <button
              type="button"
              onClick={onClearFilter}
              className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
            >
              {activeFilterLabel} ×
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleShowAll}
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
        >
          <span>{showAll ? 'Thu gọn' : 'Xem tất cả'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Doctors Grid */}
      {displayedDoctors.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center">
          <p className="text-slate-600 text-sm mb-3">
            Không tìm thấy bác sĩ phù hợp với từ khóa hoặc bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={onClearFilter}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
          >
            Xem tất cả bác sĩ
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedDoctors.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md hover:border-blue-200/80 transition-all duration-200 flex flex-col justify-between"
            >
              {/* Top: Avatar + Info */}
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-center shrink-0">
                  <img
                    src={
                      doc.avatarUrl ||
                      'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=300&q=80'
                    }
                    alt={doc.fullName}
                    className="w-16 h-16 rounded-full object-cover border-2 border-blue-50 bg-slate-100"
                  />
                  <span className="-mt-2.5 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-semibold shadow-xs whitespace-nowrap">
                    {doc.availableToday === false ? 'Lịch tuần sau' : 'Còn lịch hôm nay'}
                  </span>
                </div>

                <div className="min-w-0 pt-0.5">
                  <h3 className="text-[15px] font-bold text-slate-900 truncate">
                    {doc.fullName}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    {doc.specialtyName}
                  </p>
                  <p className="text-xs text-slate-500 mt-1.5">
                    {doc.experienceYears || 10} năm kinh nghiệm
                    <span className="mx-1.5 text-slate-300">•</span>
                    {doc.visitsCount || '800+'} lượt khám
                  </p>
                </div>
              </div>

              {/* Divider + Bottom Row */}
              <div>
                <div className="border-t border-slate-100 my-4" />
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-500">
                    Khám:{' '}
                    <span className="text-sm font-bold text-slate-900">
                      {formatVND(doc.consultationFee)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onBookDoctor(doc)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs shadow-blue-600/20 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Đặt lịch khám
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
