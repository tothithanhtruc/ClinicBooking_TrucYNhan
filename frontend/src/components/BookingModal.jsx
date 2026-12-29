import React, { useEffect, useState } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Clock, CreditCard, User, X } from 'lucide-react';
import { bookAppointment, getDoctorSlots } from '../services/clinicApi';

const PAYMENT_METHODS = [
  { id: 'CASH', label: 'Thanh toán tại phòng khám' },
  { id: 'BANK_TRANSFER', label: 'Chuyển khoản ngân hàng' },
  { id: 'MOMO', label: 'Ví điện tử MoMo' },
];

export default function BookingModal({
  isOpen,
  doctor,
  doctors,
  initialDate,
  onClose,
}) {
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [workDate, setWorkDate] = useState(
    initialDate || new Date().toISOString().slice(0, 10)
  );
  const [slots, setSlots] = useState([]);
  const [selectedSlotLabel, setSelectedSlotLabel] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedDoctorId(String(doctor?.id || doctors?.[0]?.id || ''));
      setWorkDate(initialDate || new Date().toISOString().slice(0, 10));
      setResult(null);
      setErrorMsg('');
      setSelectedSlotLabel('');
    }
  }, [isOpen, doctor, doctors, initialDate]);

  useEffect(() => {
    if (!isOpen || !selectedDoctorId || !workDate) return;
    let active = true;
    getDoctorSlots(selectedDoctorId, workDate).then((res) => {
      if (active) {
        setSlots(res);
        setSelectedSlotLabel(res[0]?.label || '');
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen, selectedDoctorId, workDate]);

  if (!isOpen) return null;

  const activeDoctor = doctors.find(
    (d) => String(d.id) === String(selectedDoctorId)
  );

  const selectedSlotObj =
    slots.find((s) => s.label === selectedSlotLabel) || slots[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    const res = await bookAppointment({
      doctorId: Number(selectedDoctorId),
      patientName,
      patientPhone,
      appointmentDate: workDate,
      startTime: selectedSlotObj?.startTime || '08:00:00',
      endTime: selectedSlotObj?.endTime || '08:30:00',
      reason,
      paymentMethod,
      paymentAmount: activeDoctor?.consultationFee || 150000,
    });

    setSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Không thể đặt lịch. Vui lòng thử lại.');
      return;
    }

    setResult(res);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đặt lịch khám bệnh"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Đặt lịch khám bệnh
            </h3>
            <p className="text-xs text-slate-500">
              Chọn khung giờ và điền thông tin để nhận mã đặt lịch
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {result ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-slate-900">
                Đặt lịch thành công!
              </h4>
              <p className="text-sm text-slate-600 mt-1">
                Mã đặt lịch của bạn:{' '}
                <span className="font-bold text-blue-600">
                  {result.data?.sagaCode ||
                    (result.data?.appointmentId
                      ? `#${result.data.appointmentId}`
                      : 'CB-2026')}
                </span>
              </p>
              {!result.fromApi && (
                <p className="text-[11px] text-amber-600 mt-1">
                  (Backend chưa chạy — đang hiển thị xác nhận chế độ xem trước)
                </p>
              )}
            </div>
            <div className="bg-slate-50 rounded-xl p-4 text-left text-xs text-slate-600 space-y-1.5">
              <p>
                <span className="font-semibold text-slate-800">Bác sĩ:</span>{' '}
                {activeDoctor?.fullName}
              </p>
              <p>
                <span className="font-semibold text-slate-800">Ngày khám:</span>{' '}
                {workDate} ({selectedSlotLabel})
              </p>
              <p>
                <span className="font-semibold text-slate-800">Bệnh nhân:</span>{' '}
                {patientName} - {patientPhone}
              </p>
              <p>
                <span className="font-semibold text-slate-800">Phí khám:</span>{' '}
                {Number(activeDoctor?.consultationFee || 150000).toLocaleString('vi-VN')}đ
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
            >
              Hoàn tất
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {errorMsg && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Doctor select */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bác sĩ khám
              </label>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} - {d.specialtyName}
                  </option>
                ))}
              </select>
            </div>

            {/* Date & Time Slots */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  Ngày khám
                </label>
                <input
                  type="date"
                  value={workDate}
                  onChange={(e) => setWorkDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  Khung giờ
                </label>
                <select
                  value={selectedSlotLabel}
                  onChange={(e) => setSelectedSlotLabel(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  {slots.map((slot) => (
                    <option key={slot.label} value={slot.label}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Patient info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  Họ và tên bệnh nhân
                </label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Nguyễn Văn B"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  required
                  pattern="[0-9+\-\s]{8,20}"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  placeholder="0901234567"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {/* Payment method */}
            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1">
                <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                Phương thức thanh toán
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.id} value={pm.id}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Triệu chứng / Ghi chú
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Mô tả ngắn triệu chứng cần khám..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-xl shadow-sm shadow-blue-600/25 cursor-pointer"
              >
                {submitting ? 'Đang xử lý...' : 'Xác nhận đặt lịch'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
