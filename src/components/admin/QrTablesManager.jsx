import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useApp } from '../../context/AppContext';
import { QrCode, ExternalLink, Printer } from 'lucide-react';
import { OUTLET_CONFIG } from '../../data/seedData';

export default function QrTablesManager() {
  const { tables, outletConfig } = useApp();
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const isLocalHost =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  const handlePrintStandee = (table) => {
    const url = `${baseUrl}#/customer/${table.table_code}`;
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>QR Standee ${table.display_name}</title>
          <style>
            body { font-family: sans-serif; text-align: center; padding: 40px; }
            .card { border: 2px solid #1c1917; border-radius: 20px; padding: 32px; display: inline-block; max-width: 340px; }
            h1 { margin: 0; font-size: 24px; }
            h2 { margin: 8px 0 16px; color: #b45309; font-size: 32px; }
            p { color: #57534e; font-size: 13px; }
          </style>
        </head>
        <body>
          <div class="card">
            <h1>${outletConfig?.name || OUTLET_CONFIG.name}</h1>
            <h2>${table.display_name}</h2>
            <p>Scan QR Code untuk melihat menu &amp; memesan dari meja Anda</p>
            <p style="font-family:monospace;font-size:11px;word-break:break-all;margin-top:20px;">${url}</p>
            <p style="margin-top:16px;"><b>${table.section}</b> • Token: ${table.qr_token_hash}</p>
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="min-h-screen bg-stone-100 p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
              QR Code Meja Customer
            </h1>
            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-200">
              {tables.length} Meja Aktif
            </span>
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
              isLocalHost
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}>
              {isLocalHost ? 'Mode Lokal (Hanya Komputer Ini)' : 'HTTPS Publik • Siap Scan iPhone & Android'}
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            {isLocalHost
              ? 'Publish proyek ke GitHub Pages lalu buka dari URL HTTPS GitHub Pages agar QR Standee ini bisa di-scan langsung dari kamera HP Apple (iPhone) & Android mana saja.'
              : 'Cetak QR standee untuk diletakkan di meja pelanggan. Langsung bisa di-scan kamera bawaan iPhone (Apple) & Android tanpa instal aplikasi.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tables.map(table => {
          const customerUrl = `${baseUrl}#/customer/${table.table_code}`;
          return (
            <div
              key={table.id}
              className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm flex flex-col items-center text-center space-y-3"
            >
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider bg-stone-100 text-stone-600 px-2 py-0.5 rounded">
                  {table.section}
                </span>
                <h3 className="text-lg font-black text-stone-900 mt-1">{table.display_name}</h3>
                <p className="text-[11px] font-mono text-stone-400">Token: {table.qr_token_hash}</p>
              </div>

              <div className="p-3 bg-stone-50 border border-stone-200 rounded-2xl">
                <QRCodeSVG value={customerUrl} size={132} level="M" />
              </div>

              <div className="w-full flex gap-2 pt-1">
                <a
                  href={`#/customer/${table.table_code}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 px-2.5 rounded-xl text-xs flex items-center justify-center space-x-1 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka QR</span>
                </a>
                <button
                  onClick={() => handlePrintStandee(table)}
                  className="bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center transition"
                  title="Cetak Standee QR"
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
