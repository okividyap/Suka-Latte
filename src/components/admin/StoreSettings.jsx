import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Store, Save, CheckCircle2, Database, RefreshCw, AlertCircle, UploadCloud } from 'lucide-react';

export default function StoreSettings() {
  const {
    outletConfig,
    updateOutletConfig,
    cloudConfig,
    saveCloudConfig,
    testCloudConnection,
    syncFromCloudNow,
    pushToCloudNow,
    currentUser
  } = useApp();

  const [form, setForm] = useState({
    name: outletConfig.name || '',
    publicUrl: outletConfig.publicUrl || 'https://okividyap.github.io/Suka-Latte',
    altPublicUrl: outletConfig.altPublicUrl || 'http://192.168.18.61:3001',
    address: outletConfig.address || '',
    phone: outletConfig.phone || '',
    receiptFooter: outletConfig.receiptFooter || '',
    taxEnabled: outletConfig.taxEnabled !== false,
    taxRatePercent: Math.round((outletConfig.taxRate ?? 0.10) * 100),
    serviceChargeEnabled: !!outletConfig.serviceChargeEnabled,
    serviceChargePercent: Math.round((outletConfig.serviceChargeRate ?? 0.05) * 100),
  });

  const [cloudForm, setCloudForm] = useState({
    mode: cloudConfig?.mode || 'API_SERVER',
    apiUrl: cloudConfig?.apiUrl || 'http://192.168.18.61:4100',
    apiKey: cloudConfig?.apiKey || '',
    outletSlug: cloudConfig?.outletSlug || 'suka-latte',
    enabled: !!cloudConfig?.enabled
  });

  useEffect(() => {
    setCloudForm({
      mode: cloudConfig?.mode || 'API_SERVER',
      apiUrl: cloudConfig?.apiUrl || 'http://192.168.18.61:4100',
      apiKey: cloudConfig?.apiKey || '',
      outletSlug: cloudConfig?.outletSlug || 'suka-latte',
      enabled: !!cloudConfig?.enabled
    });
  }, [cloudConfig]);

  const [savedNotice, setSavedNotice] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState(null);
  const [testingCloud, setTestingCloud] = useState(false);

  const handleSaveStore = (e) => {
    e.preventDefault();
    updateOutletConfig(
      {
        name: form.name.trim() || outletConfig.name,
        publicUrl: (form.publicUrl || 'https://sukalatte.com').trim().replace(/\/+$/, ''),
        altPublicUrl: (form.altPublicUrl || 'http://sukalatte.id').trim().replace(/\/+$/, ''),
        address: form.address.trim(),
        phone: form.phone.trim(),
        receiptFooter: form.receiptFooter,
        taxEnabled: form.taxEnabled,
        taxRate: Math.max(0, Math.min(100, Number(form.taxRatePercent) || 0)) / 100,
        serviceChargeEnabled: form.serviceChargeEnabled,
        serviceChargeRate: Math.max(0, Math.min(100, Number(form.serviceChargePercent) || 0)) / 100,
      },
      currentUser?.name
    );
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleSaveCloud = (e) => {
    e.preventDefault();
    saveCloudConfig(cloudForm);
    setCloudFeedback({
      ok: true,
      message: 'Konfigurasi TiDB Cloud tersimpan. Klik "Tes Koneksi" untuk memverifikasi koneksi database.'
    });
  };

  const handleTestCloud = async () => {
    setTestingCloud(true);
    setCloudFeedback(null);
    saveCloudConfig(cloudForm);
    const res = await testCloudConnection();
    setCloudFeedback(res);
    setTestingCloud(false);
  };

  const handleSyncPull = async () => {
    setTestingCloud(true);
    setCloudFeedback(null);
    saveCloudConfig(cloudForm);
    const ok = await syncFromCloudNow();
    setCloudFeedback(
      ok
        ? { ok: true, message: 'Data terbaru berhasil ditarik dari TiDB Cloud!' }
        : { ok: false, message: 'Belum ada snapshot di TiDB Cloud atau sinkronisasi belum aktif/terjangkau.' }
    );
    setTestingCloud(false);
  };

  const handleSyncPush = async () => {
    setTestingCloud(true);
    setCloudFeedback(null);
    saveCloudConfig(cloudForm);
    const ok = await pushToCloudNow();
    setCloudFeedback(
      ok
        ? { ok: true, message: 'Data lokal saat ini berhasil dikirim & disimpan ke TiDB Cloud!' }
        : { ok: false, message: 'Gagal mengirim data ke TiDB Cloud. Pastikan opsi aktif dicentang & server TiDB aktif.' }
    );
    setTestingCloud(false);
  };

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-stone-900">Profil Toko, Pajak &amp; TiDB Cloud</h1>
              <span className="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">
                Khusus Super Admin
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Atur identitas kedai, persentase PB1 / Service Charge, serta koneksi Database <b>TiDB Cloud Serverless (MySQL)</b> untuk sinkronisasi lintas HP &amp; tablet.
            </p>
          </div>
        </div>
      </div>

      {/* Landscape 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 cols): Store Profile + Tax + Service Charge */}
        <form onSubmit={handleSaveStore} className="lg:col-span-7 space-y-5">
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4 text-xs">
            <h3 className="font-black text-stone-900 text-sm border-b border-stone-100 pb-2">
              Identitas Coffee Shop (Tampil di QR Menu &amp; Struk 80mm)
            </h3>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Nama Coffee Shop / Outlet *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                className="w-full p-2.5 border border-stone-300 rounded-xl font-bold text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Domain Utama QR Menu (HTTPS)</label>
                <input
                  type="url"
                  value={form.publicUrl}
                  onChange={(e) => setForm(prev => ({ ...prev, publicUrl: e.target.value }))}
                  placeholder="https://sukalatte.com"
                  className="w-full p-2.5 border border-stone-300 rounded-xl font-mono text-xs font-bold text-amber-900"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700 block mb-1">Domain Alternatif QR Menu</label>
                <input
                  type="url"
                  value={form.altPublicUrl}
                  onChange={(e) => setForm(prev => ({ ...prev, altPublicUrl: e.target.value }))}
                  placeholder="http://sukalatte.id"
                  className="w-full p-2.5 border border-stone-300 rounded-xl font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Alamat Outlet</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                  className="w-full p-2.5 border border-stone-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700 block mb-1">Nomor Telepon / WhatsApp</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full p-2.5 border border-stone-300 rounded-xl font-mono"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Pesan Footer Struk Kasir</label>
              <textarea
                rows={2}
                value={form.receiptFooter}
                onChange={(e) => setForm(prev => ({ ...prev, receiptFooter: e.target.value }))}
                className="w-full p-2.5 border border-stone-300 rounded-xl font-mono text-xs"
              />
            </div>

            {/* Tax & Service Charge */}
            <div className="pt-2 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 space-y-2">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-black text-stone-900">Pajak Resto (PB1)</span>
                  <input
                    type="checkbox"
                    checked={form.taxEnabled}
                    onChange={(e) => setForm(prev => ({ ...prev, taxEnabled: e.target.checked }))}
                    className="w-4 h-4 accent-amber-600"
                  />
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min={0}
                    max={50}
                    disabled={!form.taxEnabled}
                    value={form.taxRatePercent}
                    onChange={(e) => setForm(prev => ({ ...prev, taxRatePercent: e.target.value }))}
                    className="w-20 p-2 border border-stone-300 rounded-lg bg-white font-mono font-black disabled:opacity-50"
                  />
                  <span className="font-bold text-stone-600">%</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 space-y-2">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-black text-stone-900">Service Charge</span>
                  <input
                    type="checkbox"
                    checked={form.serviceChargeEnabled}
                    onChange={(e) => setForm(prev => ({ ...prev, serviceChargeEnabled: e.target.checked }))}
                    className="w-4 h-4 accent-amber-600"
                  />
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min={0}
                    max={30}
                    disabled={!form.serviceChargeEnabled}
                    value={form.serviceChargePercent}
                    onChange={(e) => setForm(prev => ({ ...prev, serviceChargePercent: e.target.value }))}
                    className="w-20 p-2 border border-stone-300 rounded-lg bg-white font-mono font-black disabled:opacity-50"
                  />
                  <span className="font-bold text-stone-600">%</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {savedNotice ? (
                <span className="text-xs font-bold text-emerald-700 flex items-center space-x-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Profil toko &amp; pajak tersimpan!</span>
                </span>
              ) : <span />}
              <button
                type="submit"
                className="flex items-center space-x-1.5 bg-amber-600 hover:bg-amber-700 text-white font-black px-5 py-2.5 rounded-xl text-xs shadow transition"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Profil &amp; Pajak</span>
              </button>
            </div>
          </div>
        </form>

        {/* RIGHT COLUMN (5 cols): TiDB Cloud Serverless Integration (No. 13) */}
        <form onSubmit={handleSaveCloud} className="lg:col-span-5 space-y-5">
          <div className="bg-white p-5 rounded-2xl border border-blue-200 shadow-sm space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2">
              <div className="flex items-center space-x-2">
                <Database className="w-5 h-5 text-blue-600" />
                <h3 className="font-black text-stone-900 text-sm">Database TiDB Cloud (No. 13)</h3>
              </div>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                cloudForm.enabled && cloudForm.apiUrl ? 'bg-blue-100 text-blue-900' : 'bg-stone-100 text-stone-500'
              }`}>
                {cloudForm.enabled && cloudForm.apiUrl ? 'TiDB Aktif' : 'Mode Lokal'}
              </span>
            </div>

            <p className="text-stone-600 leading-relaxed">
              Hubungkan cluster <b>TiDB Cloud Serverless (MySQL)</b> untuk sinkronisasi <b>real-time lintas perangkat</b>. Schema SQL siap pakai ada di <code className="bg-stone-100 px-1 py-0.5 rounded">tidb/migrations/001_coffeeflow_tidb_schema.sql</code> dan server jembatan aman di <code className="bg-stone-100 px-1 py-0.5 rounded">tidb-server/server.js</code>.
            </p>

            <label className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-xl cursor-pointer">
              <span className="font-black text-blue-950">Aktifkan Sinkronisasi TiDB Cloud</span>
              <input
                type="checkbox"
                checked={cloudForm.enabled}
                onChange={(e) => setCloudForm(prev => ({ ...prev, enabled: e.target.checked }))}
                className="w-4 h-4 accent-blue-600"
              />
            </label>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Mode Koneksi TiDB Cloud</label>
              <select
                value={cloudForm.mode}
                onChange={(e) => setCloudForm(prev => ({ ...prev, mode: e.target.value }))}
                className="w-full p-2.5 border border-stone-300 rounded-xl bg-white font-bold text-xs"
              >
                <option value="API_SERVER">TiDB Sync Server Lokal / LAN (SSE Realtime — Direkomendasikan)</option>
                <option value="DATA_SERVICE">TiDB Cloud Data Service (HTTPS REST Endpoint)</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">
                {cloudForm.mode === 'DATA_SERVICE' ? 'URL Endpoint TiDB Data Service' : 'URL TiDB Sync Server'}
              </label>
              <input
                type="url"
                value={cloudForm.apiUrl}
                onChange={(e) => setCloudForm(prev => ({ ...prev, apiUrl: e.target.value }))}
                placeholder={
                  cloudForm.mode === 'DATA_SERVICE'
                    ? 'https://ap-southeast-1.data.tidbcloud.com/api/v1beta/app/.../endpoint/snapshot'
                    : 'https://sukalatte.com'
                }
                className="w-full p-2.5 border border-stone-300 rounded-xl font-mono text-[11px]"
              />
              <p className="text-[10px] text-stone-400 mt-1">
                {cloudForm.mode === 'DATA_SERVICE'
                  ? 'Masukkan URL endpoint dari TiDB Cloud Data Service App Anda.'
                  : 'Gunakan domain publik Suka Latte (https://sukalatte.com atau http://sukalatte.id) yang diarahkan ke tidb-server.'}
              </p>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">API Key / Token Keamanan (Opsional)</label>
              <input
                type="password"
                value={cloudForm.apiKey}
                onChange={(e) => setCloudForm(prev => ({ ...prev, apiKey: e.target.value }))}
                placeholder="Isi jika TIDB_API_KEY diaktifkan di .env"
                className="w-full p-2.5 border border-stone-300 rounded-xl font-mono text-[11px]"
              />
              <p className="text-[10px] text-stone-400 mt-1">
                *Kredensial password TiDB Cloud (TIDB_USER &amp; TIDB_PASSWORD) disimpan aman di file <code>.env</code> server, tidak pernah terekspos ke browser.
              </p>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Outlet Slug</label>
              <input
                type="text"
                value={cloudForm.outletSlug}
                onChange={(e) => setCloudForm(prev => ({ ...prev, outletSlug: e.target.value }))}
                className="w-full p-2.5 border border-stone-300 rounded-xl font-mono text-xs font-bold"
              />
            </div>

            {cloudFeedback && (
              <div className={`p-3 rounded-xl font-bold flex items-start space-x-2 border ${
                cloudFeedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}>
                {cloudFeedback.ok ? <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                <span>{cloudFeedback.message}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="submit"
                className="bg-stone-900 hover:bg-stone-800 text-white font-bold py-2.5 px-3 rounded-xl transition"
              >
                Simpan Konfigurasi
              </button>
              <button
                type="button"
                disabled={testingCloud}
                onClick={handleTestCloud}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2.5 px-3 rounded-xl transition"
              >
                {testingCloud ? 'Mengecek...' : 'Tes Koneksi TiDB'}
              </button>
              <button
                type="button"
                disabled={testingCloud}
                onClick={handleSyncPush}
                className="bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-1"
                title="Kirim data lokal saat ini ke TiDB Cloud"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Push ke TiDB</span>
              </button>
              <button
                type="button"
                disabled={testingCloud}
                onClick={handleSyncPull}
                className="bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-1"
                title="Tarik data terbaru dari TiDB Cloud"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Tarik dari TiDB</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
