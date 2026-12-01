import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Coffee, Monitor, Utensils, ShieldCheck, Package, Edit3, Printer, ArrowRight, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function PortalLanding() {
  const { tables, staffSession, outletConfig } = useApp();
  const [selectedTable, setSelectedTable] = useState('T05');

  const githubPagesUrl = (
    outletConfig?.publicUrl ||
    window?.COFFEEFLOW_TIDB_CONFIG?.publicBaseUrl ||
    'https://okividyap.github.io/Suka-Latte'
  ).replace(/\/+$/, '');
  const wifiLanUrl = (
    outletConfig?.altPublicUrl ||
    window?.COFFEEFLOW_TIDB_CONFIG?.altBaseUrl ||
    'http://192.168.18.61:3001'
  ).replace(/\/+$/, '');
  const [qrMode, setQrMode] = useState(() =>
    window.location.hostname.endsWith('.github.io') ? 'GITHUB' : 'WIFI'
  );
  const activeQrBase = qrMode === 'GITHUB' ? githubPagesUrl : wifiLanUrl;
  const customerUrl = `${activeQrBase}/#/customer/${selectedTable}`;

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto w-full space-y-8">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-2 bg-amber-600/20 border border-amber-500/30 text-amber-300 px-3.5 py-1 rounded-full text-xs font-bold">
            <Coffee className="w-4 h-4" />
            <span>{outletConfig.name} • Sistem Terpisah (QR Customer vs Akun Server)</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            {outletConfig?.name || 'Suka Latte POS'}
          </h1>
          <p className="text-sm text-stone-400 max-w-2xl mx-auto">
            Pilih akses di bawah ini. Orderan dari <b>QR Customer</b> tetap masuk secara <i>real-time</i> ke <b>Akun Server</b>, tetapi tampilan dan fitur keduanya dipisahkan sepenuhnya.
          </p>
        </div>

        {/* 2 Separate Systems Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* SISTEM 1: QR MENU CUSTOMER */}
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 flex flex-col justify-between shadow-2xl space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider bg-amber-600 text-white px-2.5 py-1 rounded-lg">
                  Sistem 1 — Khusus Pelanggan
                </span>
                <Utensils className="w-5 h-5 text-amber-400" />
              </div>

              <div>
                <h2 className="text-xl font-black text-white">QR Menu Self-Order</h2>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                  Hanya menampilkan daftar <b>makanan &amp; minuman</b>, pilihan varian/catatan, keranjang, dan status pesanan meja. <b>Tidak ada</b> tombol atau fitur server di halaman ini.
                </p>
              </div>

              {/* Table Selector + Live QR Preview */}
              <div className="bg-stone-950 p-4 rounded-2xl border border-stone-800 flex items-center space-x-4">
                <div className="bg-white p-2 rounded-xl flex-shrink-0">
                  <QRCodeSVG value={customerUrl} size={96} level="M" />
                </div>
                <div className="flex-1 space-y-2">
                  <label className="text-[11px] font-bold text-stone-400 uppercase block">
                    Pilih Meja QR Uji Coba:
                  </label>
                  <select
                    value={selectedTable}
                    onChange={(e) => setSelectedTable(e.target.value)}
                    className="w-full bg-stone-900 border border-stone-700 text-amber-300 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {tables.map(t => (
                      <option key={t.id} value={t.table_code}>
                        {t.display_name} — {t.section}
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setQrMode('WIFI')}
                      className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-bold border transition ${
                        qrMode === 'WIFI'
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-stone-900 text-stone-400 border-stone-700'
                      }`}
                    >
                      Wi-Fi HP (Langsung)
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrMode('GITHUB')}
                      className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-bold border transition ${
                        qrMode === 'GITHUB'
                          ? 'bg-amber-600 text-white border-amber-500'
                          : 'bg-stone-900 text-stone-400 border-stone-700'
                      }`}
                    >
                      GitHub Pages
                    </button>
                  </div>
                  <p className="text-[10px] font-mono text-amber-300/90 break-all">
                    {customerUrl}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Link
                to={`/customer/${selectedTable}`}
                className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-extrabold py-3 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-lg transition"
              >
                <span>Buka Menu Customer ({selectedTable})</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={`#/customer/${selectedTable}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold py-3 px-3.5 rounded-xl text-xs flex items-center justify-center space-x-1.5 border border-stone-700 transition"
                title="Buka di tab baru untuk simulasi 2 layar bersamaan"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Tab Baru</span>
              </a>
            </div>
          </div>

          {/* SISTEM 2: AKUN SERVER / POS STAF */}
          <div className="bg-stone-900 border border-amber-600/40 rounded-3xl p-6 flex flex-col justify-between shadow-2xl space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider bg-emerald-600 text-white px-2.5 py-1 rounded-lg">
                  Sistem 2 — Akun Server / Staf
                </span>
                <Monitor className="w-5 h-5 text-emerald-400" />
              </div>

              <div>
                <h2 className="text-xl font-black text-white">Dashboard Server, Menu &amp; Inventori</h2>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                  Akses internal staf dengan login akun. Menerima seluruh orderan dari QR meja secara <i>real-time</i> serta mengelola operasional penuh coffee shop.
                </p>
              </div>

              {/* Feature List inside Server Account */}
              <div className="bg-stone-950 p-4 rounded-2xl border border-stone-800 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="flex items-center space-x-2 text-stone-300">
                  <Monitor className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Terima Order QR &amp; Repeat Order</span>
                </div>
                <div className="flex items-center space-x-2 text-stone-300">
                  <Edit3 className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span><b>Edit Menu</b>, Harga &amp; Sold Out</span>
                </div>
                <div className="flex items-center space-x-2 text-stone-300">
                  <Package className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  <span><b>Sistem Inventori</b> &amp; BOM Resep</span>
                </div>
                <div className="flex items-center space-x-2 text-stone-300">
                  <Printer className="w-4 h-4 text-orange-400 flex-shrink-0" />
                  <span>Cetak Terpisah Bar &amp; Kitchen</span>
                </div>
                <div className="flex items-center space-x-2 text-stone-300">
                  <Coffee className="w-4 h-4 text-amber-300 flex-shrink-0" />
                  <span>Pembayaran Cash &amp; Shift Kasir</span>
                </div>
                <div className="flex items-center space-x-2 text-stone-300">
                  <ShieldCheck className="w-4 h-4 text-purple-400 flex-shrink-0" />
                  <span>Laporan CSV &amp; Audit Trail Log</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Link
                to={staffSession ? '/server/pos' : '/server/login'}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-lg transition"
              >
                <span>{staffSession ? `Lanjutkan sebagai ${staffSession.name}` : 'Masuk ke Akun Server (Login)'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={staffSession ? '#/server/pos' : '#/server/login'}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold py-3 px-3.5 rounded-xl text-xs flex items-center justify-center space-x-1.5 border border-stone-700 transition"
                title="Buka Akun Server di tab baru"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Tab Baru</span>
              </a>
            </div>
          </div>
        </div>

        {/* Tip */}
        <p className="text-center text-xs text-stone-500">
          💡 <b>Tips Pengujian:</b> Klik <b>Tab Baru</b> pada QR Customer dan <b>Masuk ke Akun Server</b> di tab ini agar Anda bisa melihat pesanan masuk, edit menu, dan pengurangan stok inventori secara langsung!
        </p>
      </div>
    </div>
  );
}
