import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { printGateway } from '../../services/printGateway';
import { Printer, CheckCircle2, AlertCircle, FileText, Save, Play, RefreshCw } from 'lucide-react';

export default function PrinterGatewaySettings() {
  const { printJobs, setActiveReceiptPreview } = useApp();

  const [cfg, setCfg] = useState(() => printGateway.loadGatewayConfig());
  const [bridgeStatus, setBridgeStatus] = useState(null); // null | { online, message }
  const [testResult, setTestResult] = useState(null);
  const [checking, setChecking] = useState(false);

  const updatePrinterField = (stationKey, field, value) => {
    setCfg(prev => ({
      ...prev,
      printers: {
        ...prev.printers,
        [stationKey]: {
          ...prev.printers[stationKey],
          [field]: field === 'port' ? Number(value) || 9100 : value
        }
      }
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    printGateway.saveGatewayConfig(cfg);
    setTestResult({ ok: true, message: 'Konfigurasi IP Printer & Local Print Gateway tersimpan!' });
  };

  const handleCheckBridge = async () => {
    setChecking(true);
    printGateway.saveGatewayConfig(cfg);
    const res = await printGateway.checkBridgeHealth();
    setBridgeStatus(
      res.online
        ? { online: true, message: `Bridge Online di ${cfg.gatewayUrl} (Jobs tercetak: ${res.data?.processedJobs || 0})` }
        : { online: false, message: `Bridge Offline di ${cfg.gatewayUrl}. Jalankan: cd print-gateway && node server.js` }
    );
    setChecking(false);
  };

  const handleTestPrint = async (stationKey) => {
    printGateway.saveGatewayConfig(cfg);
    setTestResult({ ok: true, message: `Mengirim tes cetak ke ${cfg.printers[stationKey].name}...` });
    const res = await printGateway.testPhysicalPrinter(stationKey);
    setTestResult(
      res.ok
        ? { ok: true, message: `Tes cetak BERHASIL terkirim ke ${cfg.printers[stationKey].ip}:${cfg.printers[stationKey].port}!` }
        : { ok: false, message: res.error || 'Gagal mencetak tes ke printer fisik.' }
    );
  };

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-black text-stone-900 tracking-tight">
              Local Print Gateway Bridge (LAN &amp; Wi-Fi Port 9100)
            </h1>
            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-200">
              No. 14 • ESC/POS 80mm
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Menghubungkan browser kasir langsung ke printer thermal fisik melalui <code className="bg-stone-100 px-1 rounded">print-gateway/server.js</code> (Raw TCP Port 9100 + anti cetak ganda).
          </p>
        </div>

        <button
          type="button"
          disabled={checking}
          onClick={handleCheckBridge}
          className="flex items-center space-x-1.5 bg-stone-900 hover:bg-stone-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow transition"
        >
          <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
          <span>{checking ? 'Mengecek Bridge...' : 'Cek Status Bridge'}</span>
        </button>
      </div>

      {/* Bridge Status Banner */}
      {bridgeStatus && (
        <div className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center space-x-2 ${
          bridgeStatus.online
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-amber-50 border-amber-300 text-amber-950'
        }`}>
          {bridgeStatus.online ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-amber-600" />}
          <span>{bridgeStatus.message}</span>
        </div>
      )}

      {testResult && (
        <div className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center space-x-2 ${
          testResult.ok
            ? 'bg-blue-50 border-blue-200 text-blue-900'
            : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {testResult.ok ? <CheckCircle2 className="w-4 h-4 text-blue-600" /> : <AlertCircle className="w-4 h-4 text-red-600" />}
          <span>{testResult.message}</span>
        </div>
      )}

      {/* Bridge & Printer Config Form */}
      <form onSubmit={handleSave} className="space-y-4">
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 text-xs">
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1 max-w-xs">
              <label className="font-bold text-stone-700 block mb-1">URL Local Print Gateway:</label>
              <input
                type="text"
                value={cfg.gatewayUrl}
                onChange={(e) => setCfg(prev => ({ ...prev, gatewayUrl: e.target.value }))}
                className="w-full p-2 border border-stone-300 rounded-xl font-mono font-bold"
              />
            </div>

            <label className="flex items-center space-x-2 cursor-pointer pt-4 sm:pt-5 font-bold text-stone-800">
              <input
                type="checkbox"
                checked={!!cfg.autoSendToBridge}
                onChange={(e) => setCfg(prev => ({ ...prev, autoSendToBridge: e.target.checked }))}
                className="w-4 h-4 accent-amber-600"
              />
              <span>Kirim otomatis ke Printer Fisik saat konfirmasi / bayar</span>
            </label>
          </div>

          <button
            type="submit"
            className="flex items-center justify-center space-x-1.5 bg-amber-600 hover:bg-amber-700 text-white font-black px-5 py-2.5 rounded-xl shadow transition"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Pengaturan</span>
          </button>
        </div>

        {/* 3 Printer Adapters Cards (Landscape 3 Columns) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {['BAR', 'KITCHEN', 'RECEIPT'].map(stationKey => {
            const p = cfg.printers[stationKey];
            const badgeStyle =
              stationKey === 'BAR'
                ? 'text-amber-800 bg-amber-50'
                : stationKey === 'KITCHEN'
                ? 'text-orange-800 bg-orange-50'
                : 'text-stone-800 bg-stone-100';
            const stationTitle =
              stationKey === 'BAR'
                ? 'Stasiun Bar (Minuman)'
                : stationKey === 'KITCHEN'
                ? 'Stasiun Kitchen (Makanan)'
                : 'Struk Kasir & Z-Report';

            return (
              <div key={stationKey} className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm space-y-3 text-xs">
                <div className="flex justify-between items-start">
                  <div>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${badgeStyle}`}>
                      {stationTitle}
                    </span>
                    <h3 className="font-black text-stone-900 text-sm mt-1">{p.name}</h3>
                  </div>
                  <Printer className="w-4 h-4 text-stone-400" />
                </div>

                <div className="space-y-2 pt-2 border-t border-stone-100">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-stone-500 block mb-0.5">Koneksi</label>
                      <select
                        value={p.connectionType}
                        onChange={(e) => updatePrinterField(stationKey, 'connectionType', e.target.value)}
                        className="w-full p-1.5 border border-stone-300 rounded-lg bg-white font-bold"
                      >
                        <option value="LAN">LAN / Ethernet</option>
                        <option value="WIFI">Wi-Fi</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-stone-500 block mb-0.5">Port Raw</label>
                      <input
                        type="number"
                        value={p.port}
                        onChange={(e) => updatePrinterField(stationKey, 'port', e.target.value)}
                        className="w-full p-1.5 border border-stone-300 rounded-lg font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-stone-500 block mb-0.5">IP Statis Printer</label>
                    <input
                      type="text"
                      value={p.ip}
                      onChange={(e) => updatePrinterField(stationKey, 'ip', e.target.value)}
                      className="w-full p-1.5 border border-stone-300 rounded-lg font-mono font-bold"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTestPrint(stationKey)}
                    className="w-full mt-1 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold py-2 rounded-xl flex items-center justify-center space-x-1.5 transition"
                  >
                    <Play className="w-3.5 h-3.5 text-amber-600" />
                    <span>Tes Cetak Fisik ({p.ip})</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </form>

      {/* Print Jobs Outbox Ledger Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-stone-200 flex justify-between items-center">
          <h3 className="font-black text-stone-900 text-sm">
            Buku Catatan Pekerjaan Cetak (Print Job Outbox Ledger)
          </h3>
          <span className="text-xs font-mono text-stone-500">{printJobs.length} print jobs</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
              <tr>
                <th className="p-3">Waktu (WITA)</th>
                <th className="p-3">Order</th>
                <th className="p-3">Stasiun</th>
                <th className="p-3">Jenis Tiket</th>
                <th className="p-3">Idempotency Key</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Kertas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {printJobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-stone-400">Belum ada print job tercatat.</td>
                </tr>
              ) : (
                printJobs.map(job => (
                  <tr key={job.id} className="hover:bg-stone-50">
                    <td className="p-3 font-mono text-stone-500 whitespace-nowrap">
                      {new Date(job.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="p-3 font-bold text-stone-900">#{job.order_number}</td>
                    <td className="p-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        job.station_id === 'BAR'
                          ? 'bg-amber-100 text-amber-900'
                          : job.station_id === 'KITCHEN'
                          ? 'bg-orange-100 text-orange-900'
                          : 'bg-stone-100 text-stone-800'
                      }`}>
                        {job.station_id}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded ${
                        job.job_type === 'VOID'
                          ? 'bg-red-100 text-red-900'
                          : job.job_type === 'REPRINT'
                          ? 'bg-purple-100 text-purple-900'
                          : 'bg-stone-100 text-stone-800'
                      }`}>
                        {job.job_type}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[10px] text-stone-400 max-w-xs truncate">{job.idempotency_key}</td>
                    <td className="p-3">
                      <span className="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded">{job.status}</span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => setActiveReceiptPreview(job)}
                        className="bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold px-2.5 py-1 rounded text-xs inline-flex items-center space-x-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Struk</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
