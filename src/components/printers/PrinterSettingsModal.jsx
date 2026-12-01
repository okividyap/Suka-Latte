import React, { useState } from 'react';
import { printService } from '../../services/printService';
import { Printer, Wifi, Bluetooth, Save, CheckCircle } from 'lucide-react';

export default function PrinterSettingsModal() {
  const [settings, setSettings] = useState(() => printService.loadSettings());
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleKitchenChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      kitchenPrinter: { ...prev.kitchenPrinter, [field]: value }
    }));
  };

  const handleBarChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      barPrinter: { ...prev.barPrinter, [field]: value }
    }));
  };

  const handleSave = () => {
    printService.saveSettings(settings);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <Printer className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900">Pengaturan Printer Thermal</h1>
              <p className="text-xs text-slate-500 mt-0.5">Konfigurasi jaringan IP LAN untuk Dapur dan Bluetooth untuk Bar</p>
            </div>
          </div>

          <button
            onClick={handleSave}
            className="flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl text-xs shadow transition"
          >
            {savedSuccess ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <Save className="w-4 h-4" />}
            <span>{savedSuccess ? 'Tersimpan!' : 'Simpan'}</span>
          </button>
        </div>

        {/* Kitchen Printer (LAN) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <Wifi className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-sm">Printer Dapur (Kitchen - LAN)</h3>
            </div>
            <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
              Koneksi LAN RJ45
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">IP Address Printer</label>
              <input
                type="text"
                value={settings.kitchenPrinter.ip}
                onChange={(e) => handleKitchenChange('ip', e.target.value)}
                placeholder="192.168.1.200"
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-[10px] text-slate-400 mt-1">IP statis printer yang terhubung ke router</p>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Port ESC/POS Raw</label>
              <input
                type="number"
                value={settings.kitchenPrinter.port}
                onChange={(e) => handleKitchenChange('port', parseInt(e.target.value) || 9100)}
                placeholder="9100"
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-[10px] text-slate-400 mt-1">Standar port printer LAN adalah 9100</p>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Lebar Kertas</label>
              <select
                value={settings.kitchenPrinter.paperWidth}
                onChange={(e) => handleKitchenChange('paperWidth', e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
              >
                <option value="80mm">80mm (Standar Dapur)</option>
                <option value="58mm">58mm (Kecil)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bar Printer (Bluetooth) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <Bluetooth className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-900 text-sm">Printer Bar (Barista - Bluetooth)</h3>
            </div>
            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
              Koneksi Nirkabel Bluetooth
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Nama Perangkat Bluetooth</label>
              <input
                type="text"
                value={settings.barPrinter.bluetoothName}
                onChange={(e) => handleBarChange('bluetoothName', e.target.value)}
                placeholder="Contoh: RPP02N, PT-210, MPT-II"
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
              <p className="text-[10px] text-slate-400 mt-1">Nama printer saat pairing di tablet/HP</p>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Lebar Kertas</label>
              <select
                value={settings.barPrinter.paperWidth}
                onChange={(e) => handleBarChange('paperWidth', e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500"
              >
                <option value="58mm">58mm (Kompak untuk Bar)</option>
                <option value="80mm">80mm (Standar)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl text-xs text-blue-900 leading-relaxed">
          <p className="font-bold mb-1">💡 Catatan Integrasi Hardware:</p>
          <p>
            Sistem RestoKu telah diprogram dengan perintah standar <b>ESC/POS (Epson Standard Code for Point of Sale)</b>. Perintah ini kompatibel dengan 99% merk printer thermal di pasaran Indonesia (seperti Epson TM series, Xprinter, Imin, Sunmi, Panda, Kassen, dan Zjiang).
          </p>
        </div>
      </div>
    </div>
  );
}
