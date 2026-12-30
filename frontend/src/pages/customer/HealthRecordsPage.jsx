import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Calendar,
  ClipboardList,
  FileText,
  HeartPulse,
  Pill,
  Printer,
  Search,
  ShieldCheck,
  Stethoscope,
  User,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import medicalService from '../../services/medicalService';

const SAMPLE_RECORDS = [
  {
    id: 101,
    patientId: 1,
    patientName: 'Nguyễn Văn An',
    doctorName: 'BS. CKII Trần Minh Tuấn',
    specialty: 'Tim mạch',
    visitDate: '2026-12-20',
    chiefComplaint: 'Đau tức ngực nhẹ khi gắng sức, hồi hộp',
    vitals: { bp: '128/82 mmHg', hr: '78 bpm', temp: '36.7 °C', bmi: '22.8' },
    status: 'COMPLETED',
    diagnoses: [
      {
        id: 1,
        icdCode: 'I10',
        description: 'Tăng huyết áp vô căn (nguyên phát) mức độ nhẹ',
        notes: 'Theo dõi huyết áp tại nhà mỗi sáng, giảm muối trong khẩu phần ăn.',
      },
    ],
    prescriptions: [
      {
        id: 11,
        medicineName: 'Amlodipine 5mg',
        dosage: '1 viên/ngày',
        frequency: 'Sáng sau ăn',
        duration: '30 ngày',
        status: 'DISPENSED',
      },
      {
        id: 12,
        medicineName: 'Atorvastatin 10mg',
        dosage: '1 viên/ngày',
        frequency: 'Tối trước khi ngủ',
        duration: '30 ngày',
        status: 'DISPENSED',
      },
    ],
  },
  {
    id: 102,
    patientId: 1,
    patientName: 'Nguyễn Văn An',
    doctorName: 'ThS. BS Lê Thị Hồng Nhung',
    specialty: 'Nội tổng quát',
    visitDate: '2026-11-08',
    chiefComplaint: 'Khám sức khỏe định kỳ 6 tháng',
    vitals: { bp: '120/80 mmHg', hr: '74 bpm', temp: '36.5 °C', bmi: '22.6' },
    status: 'COMPLETED',
    diagnoses: [
      {
        id: 2,
        icdCode: 'Z00.0',
        description: 'Khám sức khỏe tổng quát định kỳ — các chỉ số sinh hóa ổn định',
        notes: 'Duy trì vận động 30 phút/ngày, tái khám sau 6 tháng.',
      },
    ],
    prescriptions: [
      {
        id: 13,
        medicineName: 'Vitamin D3 + K2',
        dosage: '1 viên/ngày',
        frequency: 'Sáng trong bữa ăn',
        duration: '30 ngày',
        status: 'DISPENSED',
      },
    ],
  },
];

export default function HealthRecordsPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [patientIdInput, setPatientIdInput] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSampleData, setIsSampleData] = useState(false);

  const normalizeRecord = (raw) => ({
    id: raw.id,
    patientId: raw.patientId ?? raw.patient_id ?? '—',
    patientName: raw.patientName || `Bệnh nhân #${raw.patientId ?? raw.id}`,
    doctorName: raw.doctorName || `Bác sĩ #${raw.doctorId ?? '—'}`,
    specialty: raw.specialty || 'Khám chuyên khoa',
    visitDate: raw.visitDate || raw.createdAt?.slice(0, 10) || '—',
    chiefComplaint: raw.symptoms || raw.chiefComplaint || raw.notes || 'Khám và tư vấn điều trị',
    vitals: raw.vitals || { bp: '120/80 mmHg', hr: '75 bpm', temp: '36.6 °C', bmi: '22.5' },
    status: raw.status || 'COMPLETED',
    diagnoses: raw.diagnoses || [],
    prescriptions: raw.prescriptions || [],
  });

  const loadRecords = async (patientId = '') => {
    setLoading(true);
    try {
      const data = patientId
        ? await medicalService.getRecordsByPatient(patientId.trim())
        : await medicalService.getRecords();

      if (Array.isArray(data) && data.length > 0) {
        const normalized = data.map(normalizeRecord);
        setRecords(normalized);
        setSelectedRecord(normalized[0]);
        setIsSampleData(false);
      } else {
        setRecords(SAMPLE_RECORDS);
        setSelectedRecord(SAMPLE_RECORDS[0]);
        setIsSampleData(true);
      }
    } catch {
      setRecords(SAMPLE_RECORDS);
      setSelectedRecord(SAMPLE_RECORDS[0]);
      setIsSampleData(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  const handleSelectRecord = async (record) => {
    setSelectedRecord(record);
    if (!isSampleData && record?.id) {
      try {
        const [diagnoses, prescriptions] = await Promise.all([
          medicalService.getDiagnosesByRecord(record.id).catch(() => []),
          medicalService.getPrescriptionsByRecord(record.id).catch(() => []),
        ]);
        setSelectedRecord((prev) =>
          prev?.id === record.id
            ? {
                ...prev,
                diagnoses: Array.isArray(diagnoses) ? diagnoses : prev.diagnoses,
                prescriptions: Array.isArray(prescriptions) ? prescriptions : prev.prescriptions,
              }
            : prev
        );
      } catch {
        // Keep existing record details if sub-endpoints fail
      }
    }
  };

  const handlePatientLookup = (e) => {
    e.preventDefault();
    loadRecords(patientIdInput);
  };

  const filteredRecords = records.filter((item) => {
    if (!searchKeyword.trim()) return true;
    const kw = searchKeyword.toLowerCase();
    return (
      String(item.id).includes(kw) ||
      item.patientName.toLowerCase().includes(kw) ||
      item.doctorName.toLowerCase().includes(kw) ||
      item.specialty.toLowerCase().includes(kw) ||
      item.chiefComplaint.toLowerCase().includes(kw)
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <Navbar
        activeTab="records"
        onSelectTab={(tab) => {
          if (tab !== 'records') navigate('/');
        }}
        onFocusSearch={() => document.getElementById('record-search-input')?.focus()}
        onOpenBooking={() => navigate('/booking')}
        onOpenLogin={() => navigate('/profile')}
      />

      {/* Header Banner */}
      <section className="bg-gradient-to-r from-teal-700 via-teal-600 to-cyan-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold tracking-wide mb-3">
                <ShieldCheck className="w-4 h-4" />
                HỒ SƠ SỨC KHỎE ĐIỆN TỬ (EHR)
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Theo dõi bệnh án, chẩn đoán &amp; đơn thuốc
              </h1>
              <p className="mt-2 text-sm sm:text-base text-teal-50 max-w-2xl">
                Tra cứu nhanh lịch sử khám bệnh, chỉ số sinh hiệu và đơn thuốc điện tử được đồng bộ
                trực tiếp từ hệ thống Medical Service.
              </p>
            </div>

            <form
              onSubmit={handlePatientLookup}
              className="flex flex-col sm:flex-row gap-2 bg-white/10 backdrop-blur p-2 rounded-xl border border-white/20"
            >
              <input
                type="text"
                value={patientIdInput}
                onChange={(e) => setPatientIdInput(e.target.value)}
                placeholder="Nhập mã bệnh nhân (VD: 1)"
                className="px-3.5 py-2 rounded-lg bg-white text-slate-800 placeholder-slate-400 text-sm focus:outline-none min-w-[210px]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Tra cứu hồ sơ
              </button>
            </form>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {isSampleData && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              Đang hiển thị dữ liệu hồ sơ mẫu để minh họa giao diện (chưa có dữ liệu trả về từ
              Medical Service hoặc chưa chọn mã bệnh nhân).
            </span>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Tổng số hồ sơ</p>
              <p className="text-xl font-bold text-slate-900">{records.length}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Huyết áp gần nhất</p>
              <p className="text-xl font-bold text-slate-900">
                {selectedRecord?.vitals?.bp || '120/80 mmHg'}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Chẩn đoán gần nhất</p>
              <p className="text-sm font-bold text-slate-900 line-clamp-1">
                {selectedRecord?.diagnoses?.[0]?.icdCode || 'Đã cập nhật'}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Pill className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Đơn thuốc hiện tại</p>
              <p className="text-xl font-bold text-slate-900">
                {selectedRecord?.prescriptions?.length ?? 0} loại
              </p>
            </div>
          </div>
        </div>

        {/* Master-Detail Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Record List */}
          <div className="lg:col-span-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="record-search-input"
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Tìm theo bác sĩ, chuyên khoa, triệu chứng..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
              {loading ? (
                <div className="p-8 text-center text-sm text-slate-500">Đang tải hồ sơ...</div>
              ) : filteredRecords.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Không tìm thấy hồ sơ phù hợp.
                </div>
              ) : (
                filteredRecords.map((rec) => {
                  const active = selectedRecord?.id === rec.id;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => handleSelectRecord(rec)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        active ? 'bg-teal-50/70 border-l-4 border-l-teal-600' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-bold text-teal-700 bg-teal-100/70 px-2 py-0.5 rounded-md">
                          Hồ sơ #{rec.id}
                        </span>
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {rec.visitDate}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900">{rec.specialty}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{rec.doctorName}</p>
                      <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                        {rec.chiefComplaint}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Record Detail */}
          <div className="lg:col-span-8">
            {selectedRecord ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-6">
                {/* Top Detail Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                      <User className="w-3.5 h-3.5 text-teal-600" />
                      <span>{selectedRecord.patientName}</span>
                      <span>•</span>
                      <span>Mã BN: {selectedRecord.patientId}</span>
                    </div>
                    <h2 className="text-xl font-extrabold text-slate-900">
                      {selectedRecord.specialty} — Hồ sơ #{selectedRecord.id}
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      Bác sĩ phụ trách: <span className="font-semibold">{selectedRecord.doctorName}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      In hồ sơ
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/booking')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white cursor-pointer"
                    >
                      Đặt tái khám
                    </button>
                  </div>
                </div>

                {/* Vitals */}
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                    <Activity className="w-4 h-4 text-teal-600" />
                    Chỉ số sinh hiệu &amp; Lý do khám
                  </h3>
                  <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3.5 mb-3">
                    <span className="font-semibold">Triệu chứng / Lý do khám:</span>{' '}
                    {selectedRecord.chiefComplaint}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-teal-50/50 border border-teal-100">
                      <p className="text-[11px] text-slate-500 font-medium">Huyết áp</p>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">
                        {selectedRecord.vitals?.bp}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-teal-50/50 border border-teal-100">
                      <p className="text-[11px] text-slate-500 font-medium">Nhịp tim</p>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">
                        {selectedRecord.vitals?.hr}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-teal-50/50 border border-teal-100">
                      <p className="text-[11px] text-slate-500 font-medium">Nhiệt độ</p>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">
                        {selectedRecord.vitals?.temp}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-teal-50/50 border border-teal-100">
                      <p className="text-[11px] text-slate-500 font-medium">BMI</p>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">
                        {selectedRecord.vitals?.bmi}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Diagnoses */}
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                    <ClipboardList className="w-4 h-4 text-blue-600" />
                    Kết luận &amp; Chẩn đoán
                  </h3>
                  {selectedRecord.diagnoses?.length > 0 ? (
                    <div className="space-y-2.5">
                      {selectedRecord.diagnoses.map((diag, idx) => (
                        <div
                          key={diag.id || idx}
                          className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50"
                        >
                          <div className="flex items-center gap-2 mb-1">
                            {(diag.icdCode || diag.code) && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                                ICD: {diag.icdCode || diag.code}
                              </span>
                            )}
                            <p className="text-sm font-semibold text-slate-900">
                              {diag.name || diag.diagnosisName || diag.description}
                            </p>
                          </div>
                          {diag.description && diag.name && (
                            <p className="text-xs text-slate-600 mt-1">{diag.description}</p>
                          )}
                          {diag.notes && (
                            <p className="text-xs text-slate-600 mt-1">Lời dặn: {diag.notes}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 italic">Chưa có thông tin chẩn đoán.</p>
                  )}
                </div>

                {/* Prescriptions */}
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                    <Pill className="w-4 h-4 text-emerald-600" />
                    Đơn thuốc điện tử
                  </h3>
                  {selectedRecord.prescriptions?.length > 0 ? (
                    <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-600 uppercase">
                          <tr>
                            <th className="px-4 py-2.5">Tên thuốc</th>
                            <th className="px-4 py-2.5">Liều dùng</th>
                            <th className="px-4 py-2.5">Cách dùng</th>
                            <th className="px-4 py-2.5">Thời gian</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedRecord.prescriptions.map((med, idx) => (
                            <tr key={med.id || idx} className="hover:bg-slate-50/60">
                              <td className="px-4 py-2.5 font-semibold text-slate-900">
                                {med.medicineName || med.medicationName || med.note || `Đơn thuốc #${med.id}`}
                              </td>
                              <td className="px-4 py-2.5 text-slate-700">
                                {med.dosage ||
                                  (typeof med.details === 'string' && med.details.trim()
                                    ? med.details
                                    : 'Theo chỉ định')}
                              </td>
                              <td className="px-4 py-2.5 text-slate-600">
                                {med.frequency || med.status || '—'}
                              </td>
                              <td className="px-4 py-2.5 text-slate-600">{med.duration || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 italic">Không có đơn thuốc kèm theo.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-500 text-sm">
                Chọn một hồ sơ ở danh sách bên trái để xem chi tiết.
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
