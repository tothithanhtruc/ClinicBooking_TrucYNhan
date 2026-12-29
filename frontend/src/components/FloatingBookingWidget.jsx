import React, { useState } from 'react';
import { Calendar, CheckCircle2, Star, X } from 'lucide-react';

export default function FloatingBookingWidget({ featuredDoctor, onQuickBook }) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || !featuredDoctor) return null;

  return (
    <aside className="hidden 2xl:block fixed bottom-6 right-6 z-30 w-72 bg-white rounded-2xl shadow-xl shadow-slate-300/50 border border-slate-100 p-4">
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Đóng tiện ích"
        className="absolute top-3 right-3 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* Nearest Appointment */}
      <div className="pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-2">
          <Calendar className="w-3.5 h-3.5 text-blue-600" />
          <span>Lịch hẹn gần nhất</span>
        </div>

        <button
          type="button"
          onClick={() => onQuickBook(featuredDoctor)}
          className="w-full text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
              {featuredDoctor.fullName}
            </span>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-500 shrink-0">
              {featuredDoctor.rating || 4.9}
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {featuredDoctor.specialtyName}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {featuredDoctor.experienceYears || 15} năm kinh nghiệm • Đặt khám ngay
          </p>
        </button>
      </div>

      {/* Quick Steps */}
      <div className="pt-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
          <span>Các bước đặt lịch</span>
        </div>
        <ol className="space-y-1.5 text-xs text-slate-600">
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
            <span>1. Chọn bác sĩ &amp; giờ khám</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
            <span>2. Điền thông tin</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
            <span>3. Nhận mã đặt lịch</span>
          </li>
        </ol>
      </div>
    </aside>
  );
}
