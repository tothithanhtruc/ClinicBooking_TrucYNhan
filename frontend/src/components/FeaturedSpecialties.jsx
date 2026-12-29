import React from 'react';
import {
  Stethoscope,
  Baby,
  Sparkles,
  HeartPulse,
  HeartHandshake,
  ArrowRight,
  Smile,
} from 'lucide-react';

const ICON_MAP = {
  NOI_TONG_QUAT: {
    Icon: Stethoscope,
    bg: 'bg-blue-50',
    text: 'text-blue-500',
    ring: 'ring-blue-100',
  },
  NHI_KHOA: {
    Icon: Baby,
    bg: 'bg-emerald-50',
    text: 'text-emerald-500',
    ring: 'ring-emerald-100',
  },
  DA_LIEU: {
    Icon: Sparkles,
    bg: 'bg-amber-50',
    text: 'text-amber-500',
    ring: 'ring-amber-100',
  },
  RANG_HAM_MAT: {
    Icon: Smile,
    bg: 'bg-cyan-50',
    text: 'text-cyan-500',
    ring: 'ring-cyan-100',
  },
  TIM_MACH: {
    Icon: HeartPulse,
    bg: 'bg-rose-50',
    text: 'text-rose-500',
    ring: 'ring-rose-100',
  },
  SAN_PHU_KHOA: {
    Icon: HeartHandshake,
    bg: 'bg-purple-50',
    text: 'text-purple-500',
    ring: 'ring-purple-100',
  },
};

export default function FeaturedSpecialties({
  specialties,
  selectedSpecialtyId,
  onSelectSpecialty,
}) {
  return (
    <section id="specialties" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-4">
      {/* Header Row */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-[#111E38] tracking-tight">
          Chuyên Khoa Nổi Bật
        </h2>
        <button
          type="button"
          onClick={() => onSelectSpecialty(null)}
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
        >
          <span>{selectedSpecialtyId ? 'Xem tất cả' : 'Xem tất cả'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* 6-column Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {specialties.slice(0, 6).map((item) => {
          const style = ICON_MAP[item.code] || ICON_MAP.NOI_TONG_QUAT;
          const IconComponent = style.Icon;
          const isSelected = selectedSpecialtyId === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                onSelectSpecialty(isSelected ? null : item.id)
              }
              className={`group bg-white rounded-2xl p-5 border transition-all duration-200 flex flex-col items-center text-center cursor-pointer ${
                isSelected
                  ? 'border-blue-500 ring-2 ring-blue-500/15 shadow-md'
                  : 'border-slate-200/75 hover:border-blue-200 hover:shadow-md hover:-translate-y-0.5'
              }`}
            >
              <div
                className={`w-14 h-14 rounded-full ${style.bg} ring-4 ${style.ring} flex items-center justify-center mb-3.5 transition-transform group-hover:scale-105`}
              >
                <IconComponent className={`w-6 h-6 ${style.text}`} />
              </div>

              <h3 className="text-sm font-bold text-slate-800 mb-1 line-clamp-1">
                {item.name}
              </h3>

              <span className="text-xs font-medium text-blue-600 group-hover:underline">
                Đặt khám ngay
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
