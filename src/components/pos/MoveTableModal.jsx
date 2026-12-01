import React, { useState } from 'react';
import { X, ArrowRightLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function MoveTableModal({ order, onClose }) {
  const { tables, moveOrderTable, currentUser } = useApp();

  const availableTables = tables.filter(
    t => t.status === 'AVAILABLE' && t.table_code !== order?.table_code
  );
  const [targetTableCode, setTargetTableCode] = useState(availableTables[0]?.table_code || '');

  if (!order) return null;

  const handleMove = (e) => {
    e.preventDefault();
    if (!targetTableCode) return;
    moveOrderTable(order.id, targetTableCode, currentUser?.name);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-sm">
      <form onSubmit={handleMove} className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-4 bg-stone-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ArrowRightLeft className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-black text-sm">Pindah Meja</h3>
              <p className="text-[11px] text-stone-400">
                Order #{order.order_number} (Asal: {order.table_name})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center text-stone-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-xs">
          {availableTables.length === 0 ? (
            <p className="text-red-600 font-bold bg-red-50 p-3 rounded-xl border border-red-200">
              Semua meja lain sedang terisi. Tidak ada meja kosong yang tersedia.
            </p>
          ) : (
            <div>
              <label className="font-bold text-stone-700 block mb-2">
                Pilih Meja Tujuan yang Kosong:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {availableTables.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTargetTableCode(t.table_code)}
                    className={`p-3 rounded-xl border text-left transition ${
                      targetTableCode === t.table_code
                        ? 'border-amber-600 bg-amber-50 text-amber-950 font-black ring-2 ring-amber-500'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <p className="text-sm font-black">{t.display_name}</p>
                    <p className="text-[10px] text-stone-500">{t.section} • {t.capacity} org</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-stone-50 border-t border-stone-200 flex justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-200 rounded-xl"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={!targetTableCode}
            className="px-5 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-black rounded-xl text-xs shadow transition"
          >
            Pindahkan ke {targetTableCode || '...'}
          </button>
        </div>
      </form>
    </div>
  );
}
