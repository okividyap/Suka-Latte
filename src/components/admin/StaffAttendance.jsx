import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { isAdminOrSuperAdmin } from '../../constants/orderStatus';
import { Fingerprint, LogIn, LogOut, Clock, CheckCircle2, AlertCircle, Download, Users } from 'lucide-react';

export default function StaffAttendance() {
  const {
    staffAccounts,
    staffSession,
    currentRole,
    outletConfig,
    attendanceLogs,
    clockInStaff,
    clockOutStaff
  } = useApp();

  const isAdmin = isAdminOrSuperAdmin(currentRole);
  const activeAccounts = staffAccounts.filter(s => s.is_active !== false);

  const [selectedStaffId, setSelectedStaffId] = useState(staffSession?.id || activeAccounts[0]?.id || '');
  const [pin, setPin] = useState('');
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text }

  const onDutyLogs = attendanceLogs.filter(a => !a.clock_out_at);
  const isSelectedOnDuty = onDutyLogs.some(a => a.staff_id === selectedStaffId);

  const visibleLogs = isAdmin
    ? attendanceLogs
    : attendanceLogs.filter(a => a.staff_id === staffSession?.id);

  // Aggregate monthly hours per staff (for Admin/Super Admin)
  const staffSummaryMap = {};
  attendanceLogs.forEach(log => {
    if (!staffSummaryMap[log.staff_id]) {
      staffSummaryMap[log.staff_id] = {
        name: log.staff_name,
        role: log.staff_role,
        sessions: 0,
        totalMinutes: 0
      };
    }
    staffSummaryMap[log.staff_id].sessions += 1;
    if (log.duration_minutes) {
      staffSummaryMap[log.staff_id].totalMinutes += log.duration_minutes;
    } else {
      const liveMin = Math.max(1, Math.round((Date.now() - new Date(log.clock_in_at).getTime()) / 60000));
      staffSummaryMap[log.staff_id].totalMinutes += liveMin;
    }
  });
  const staffWorkSummary = Object.values(staffSummaryMap).sort((a, b) => b.totalMinutes - a.totalMinutes);

  const formatDuration = (mins) => {
    if (mins === null || mins === undefined) return 'Sedang Bertugas';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h} jam ${m} mnt`;
  };

  const handleAttendanceAction = (actionType) => {
    setFeedback(null);
    if (!selectedStaffId || !pin.trim()) {
      setFeedback({ type: 'error', text: 'Pilih staf dan masukkan PIN terlebih dahulu.' });
      return;
    }

    try {
      if (actionType === 'IN') {
        const rec = clockInStaff(selectedStaffId, pin, notes);
        setFeedback({ type: 'success', text: `Clock-In berhasil! Selamat bertugas, ${rec.staff_name}.` });
      } else {
        const rec = clockOutStaff(selectedStaffId, pin, notes);
        setFeedback({ type: 'success', text: `Clock-Out berhasil! Terima kasih, ${rec.staff_name} (${formatDuration(rec.duration_minutes)}).` });
      }
      setPin('');
      setNotes('');
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleExportCSV = () => {
    let csv = `Nama Staf,Role,Jam Masuk (WITA),Jam Pulang (WITA),Durasi (Menit),Catatan\n`;
    visibleLogs.forEach(l => {
      const inStr = new Date(l.clock_in_at).toLocaleString('id-ID', { timeZone: outletConfig.timezone });
      const outStr = l.clock_out_at ? new Date(l.clock_out_at).toLocaleString('id-ID', { timeZone: outletConfig.timezone }) : 'ON DUTY';
      csv += `"${l.staff_name}","${l.staff_role}","${inStr}","${outStr}",${l.duration_minutes || 0},"${(l.notes || '').replace(/"/g, '""')}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Absensi_Staf_CoffeeFlow_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-black text-stone-900 tracking-tight">
              Absensi Staf (Clock-In &amp; Clock-Out)
            </h1>
            <span className="text-xs font-bold bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded-full">
              {onDutyLogs.length} Staf On Duty
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Absen masuk dan pulang menggunakan PIN masing-masing staf. Rekap jam kerja tercatat otomatis dalam waktu WITA.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-1.5 bg-stone-900 hover:bg-stone-800 text-white font-bold px-4 py-2 rounded-xl text-xs shadow transition"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor CSV Absensi</span>
          </button>
        )}
      </div>

      {/* Tablet Landscape 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (5 cols): Mesin Absensi PIN */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2.5 border-b border-stone-100 pb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Fingerprint className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-stone-900 text-sm">Terminal Absensi PIN</h3>
              <p className="text-[11px] text-stone-500">Pilih nama Anda lalu masukkan PIN staf</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-stone-700 block mb-1">Pilih Nama Staf:</label>
              <select
                value={selectedStaffId}
                onChange={(e) => {
                  setSelectedStaffId(e.target.value);
                  setFeedback(null);
                }}
                className="w-full p-2.5 border border-stone-300 rounded-xl bg-white font-bold text-stone-900"
              >
                {activeAccounts.map(acc => {
                  const duty = onDutyLogs.some(l => l.staff_id === acc.id);
                  return (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.label}) {duty ? '• [ON DUTY]' : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Masukkan PIN Staf:</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => { setPin(e.target.value); setFeedback(null); }}
                placeholder="••••"
                className="w-full p-3 border border-stone-300 rounded-xl font-mono font-black text-center text-lg tracking-[0.5em]"
              />
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Catatan Shift (Opsional):</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Shift Pagi / Lembur"
                className="w-full p-2.5 border border-stone-300 rounded-xl"
              />
            </div>

            {feedback && (
              <div className={`p-3 rounded-xl font-bold flex items-center space-x-2 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}>
                {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isSelectedOnDuty}
                onClick={() => handleAttendanceAction('IN')}
                className="flex items-center justify-center space-x-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-black py-3 rounded-xl shadow transition"
              >
                <LogIn className="w-4 h-4" />
                <span>Clock-In (Masuk)</span>
              </button>

              <button
                type="button"
                disabled={!isSelectedOnDuty}
                onClick={() => handleAttendanceAction('OUT')}
                className="flex items-center justify-center space-x-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white font-black py-3 rounded-xl shadow transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Clock-Out (Pulang)</span>
              </button>
            </div>
          </div>

          {/* Currently On Duty Strip */}
          <div className="pt-3 border-t border-stone-100 space-y-2">
            <p className="text-[11px] font-black text-stone-500 uppercase">Sedang Bertugas Sekarang:</p>
            {onDutyLogs.length === 0 ? (
              <p className="text-xs text-stone-400">Belum ada staf yang Clock-In.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {onDutyLogs.map(l => (
                  <span
                    key={l.id}
                    className="inline-flex items-center space-x-1.5 bg-emerald-50 border border-emerald-200 text-emerald-900 px-2.5 py-1 rounded-xl text-xs font-bold"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{l.staff_name}</span>
                    <span className="text-[10px] font-mono text-emerald-700">
                      ({new Date(l.clock_in_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })})
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): Rekap Jam Kerja + Log Absensi */}
        <div className="lg:col-span-7 space-y-5">
          {isAdmin && (
            <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-stone-200 flex items-center space-x-2">
                <Users className="w-4 h-4 text-amber-600" />
                <h3 className="font-black text-stone-900 text-sm">Rekap Total Jam Kerja Staf (Admin &amp; Super Admin)</h3>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {staffWorkSummary.map((s, idx) => (
                  <div key={idx} className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-stone-900">{s.name}</p>
                      <p className="text-[10px] text-stone-500">{s.role} • {s.sessions} kali hadir</p>
                    </div>
                    <span className="font-mono font-black text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                      {formatDuration(s.totalMinutes)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Attendance Logs Table */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-stone-200 flex items-center justify-between">
              <h3 className="font-black text-stone-900 text-sm">
                {isAdmin ? 'Riwayat Absensi Semua Staf' : 'Riwayat Absensi Saya'}
              </h3>
              <span className="text-xs font-mono text-stone-500">{visibleLogs.length} catatan</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3">Nama Staf</th>
                    <th className="p-3">Clock-In</th>
                    <th className="p-3">Clock-Out</th>
                    <th className="p-3">Durasi</th>
                    <th className="p-3">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {visibleLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-stone-400">Belum ada riwayat absensi.</td>
                    </tr>
                  ) : (
                    visibleLogs.map(log => (
                      <tr key={log.id} className="hover:bg-stone-50">
                        <td className="p-3">
                          <p className="font-bold text-stone-900">{log.staff_name}</p>
                          <p className="text-[10px] text-stone-500">{log.staff_role}</p>
                        </td>
                        <td className="p-3 font-mono text-emerald-700 font-bold whitespace-nowrap">
                          {new Date(log.clock_in_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                        </td>
                        <td className="p-3 font-mono text-stone-600 whitespace-nowrap">
                          {log.clock_out_at
                            ? new Date(log.clock_out_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })
                            : <span className="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">ON DUTY</span>}
                        </td>
                        <td className="p-3 font-mono font-bold text-stone-800 whitespace-nowrap">
                          {formatDuration(log.duration_minutes)}
                        </td>
                        <td className="p-3 text-stone-500">{log.notes}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
