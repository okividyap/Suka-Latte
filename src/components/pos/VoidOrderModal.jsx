import React, { useState } from 'react';
import { X, AlertTriangle, Lock, Ban } from 'lucide-react';
import { useApp, verifyAdminPin } from '../../context/AppContext';
import { isAdminOrSuperAdmin } from '../../constants/orderStatus';

export default function VoidOrderModal({ order, onClose }) {
  const { voidOrder, currentRole, currentUser } = useApp();

  const [reason, setReason] = useState('');
  const [adminPin, setAdminPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!order) return null;

  const isInProduction = !!order.confirmed_at;
  const needsAdminPin = isInProduction && !isAdminOrSuperAdmin(currentRole);

  const quickReasons = [
    'Customer membatalkan pesanan',
    'Salah input meja / item',
    'Bahan baku habis di dapur/bar',
    'Customer tunggu terlalu lama'
  ];

  const handleConfirmVoid = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setErrorMsg('Alasan pembatalan wajib diisi.');
      return;
    }

    let authorizedBy = currentUser?.name;
    if (needsAdminPin) {
      const admin = verifyAdminPin(adminPin);
      if (!admin) {
        setErrorMsg('PIN Admin / Super Admin salah! (Demo: Admin 1212 / Super Admin 1234)');
        return;
      }
      authorizedBy = `${admin.name} (Otorisasi PIN)`;
    }

    try {
      voidOrder(order.id, reason.trim(), authorizedBy);
      onClose();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-sm">
      <form onSubmit={handleConfirmVoid} className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-4 bg-red-700 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Ban className="w-5 h-5" />
            <div>
              <h3 className="font-black text-sm">Batalkan / Void Order</h3>
              <p className="text-[11px] text-red-200">
                #{order.order_number} • {order.table_name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {isInProduction && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-950 flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Order ini sudah dikirim ke produksi. Pembatalan akan mencetak <b>Tiket [VOID]</b> ke Bar/Kitchen, mengembalikan stok bahan baku, dan tercatat di Audit Log.
              </p>
            </div>
          )}

          <div>
            <label className="font-bold text-stone-700 block mb-1">Alasan Pembatalan *</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setErrorMsg('');
              }}
              placeholder="Tuliskan alasan pembatalan..."
              className="w-full p-2.5 border border-stone-300 rounded-xl font-semibold"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {quickReasons.map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className="text-[10px] font-bold bg-stone-100 hover:bg-stone-200 text-stone-700 px-2 py-1 rounded-lg"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {needsAdminPin && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl space-y-2">
              <div className="flex items-center space-x-1.5 text-red-900 font-bold">
                <Lock className="w-4 h-4 text-red-600" />
                <span>Otorisasi PIN Admin / Super Admin Diperlukan</span>
              </div>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                value={adminPin}
                onChange={(e) => {
                  setAdminPin(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="Masukkan PIN Admin (1212) / Super Admin (1234)"
                className="w-full p-2.5 border border-red-300 rounded-xl bg-white text-center font-mono font-bold tracking-widest"
              />
            </div>
          )}

          {errorMsg && (
            <p className="text-red-700 font-bold bg-red-50 border border-red-200 p-2.5 rounded-xl">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="p-4 bg-stone-50 border-t border-stone-200 flex justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-200 rounded-xl"
          >
            Kembali
          </button>
          <button
            type="submit"
            className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-black rounded-xl text-xs shadow transition"
          >
            Konfirmasi Void / Batalkan
          </button>
        </div>
      </form>
    </div>
  );
}
