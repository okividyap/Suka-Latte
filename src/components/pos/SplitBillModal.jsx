import React, { useState } from 'react';
import { X, Scissors, Plus, Minus } from 'lucide-react';
import { useApp, calculateOrderTotals } from '../../context/AppContext';

export default function SplitBillModal({ order, onClose, onSplitCreated }) {
  const { splitOrderBill, outletConfig, currentUser } = useApp();

  const [splitMap, setSplitMap] = useState({});
  const [errorMsg, setErrorMsg] = useState('');

  if (!order) return null;

  const updateSplitQty = (itemId, maxQty, delta) => {
    setErrorMsg('');
    setSplitMap(prev => {
      const current = prev[itemId] || 0;
      const next = Math.min(maxQty, Math.max(0, current + delta));
      return { ...prev, [itemId]: next };
    });
  };

  const selectedItems = order.items
    .filter(i => (splitMap[i.id] || 0) > 0)
    .map(i => ({ ...i, quantity: splitMap[i.id] }));

  const totalQtyAll = order.items.reduce((a, i) => a + i.quantity, 0);
  const totalQtySelected = selectedItems.reduce((a, i) => a + i.quantity, 0);
  const canSplit = totalQtySelected > 0 && totalQtySelected < totalQtyAll;

  const splitTotals = calculateOrderTotals(selectedItems, outletConfig, 0);

  const handleConfirmSplit = (e) => {
    e.preventDefault();
    try {
      const newSplitOrder = splitOrderBill(order.id, splitMap, currentUser?.name);
      onClose();
      if (onSplitCreated && newSplitOrder) {
        onSplitCreated(newSplitOrder);
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-sm">
      <form onSubmit={handleConfirmSplit} className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 bg-stone-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Scissors className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-black text-sm">Pisah Tagihan (Split Bill)</h3>
              <p className="text-[11px] text-stone-400">
                #{order.order_number} • {order.table_name}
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

        <div className="p-5 overflow-y-auto space-y-3 text-xs flex-1">
          <p className="text-stone-600 bg-amber-50 border border-amber-200 p-3 rounded-xl">
            Pilih item dan jumlah yang ingin dipisahkan ke tagihan tersendiri untuk dibayar sekarang. Sisa item tetap aktif di meja asal.
          </p>

          <div className="space-y-2">
            {order.items.map(item => {
              const qtySelected = splitMap[item.id] || 0;
              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border flex items-center justify-between transition ${
                    qtySelected > 0 ? 'bg-amber-50/70 border-amber-400' : 'bg-white border-stone-200'
                  }`}
                >
                  <div className="flex-1 mr-3">
                    <p className="font-bold text-stone-900">{item.product_name}</p>
                    <p className="text-[11px] text-stone-500">
                      Tersedia: <b>{item.quantity}x</b> @ Rp {item.unit_price.toLocaleString('id-ID')}
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => updateSplitQty(item.id, item.quantity, -1)}
                      className="w-7 h-7 rounded-lg bg-stone-100 hover:bg-stone-200 flex items-center justify-center font-bold"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center font-mono font-black text-sm">
                      {qtySelected}/{item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateSplitQty(item.id, item.quantity, 1)}
                      className="w-7 h-7 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 flex items-center justify-center font-bold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {errorMsg && (
            <p className="text-red-700 font-bold bg-red-50 border border-red-200 p-2.5 rounded-xl">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="p-4 bg-stone-50 border-t border-stone-200 space-y-2.5 text-xs">
          <div className="flex justify-between font-black text-sm text-stone-900">
            <span>Total Tagihan Pecahan ({totalQtySelected} item)</span>
            <span className="text-amber-800">Rp {splitTotals.grand_total.toLocaleString('id-ID')}</span>
          </div>

          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-bold text-stone-600 hover:bg-stone-200 rounded-xl"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!canSplit}
              className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-black py-2.5 px-4 rounded-xl shadow transition"
            >
              Pisah Tagihan &amp; Lanjut Bayar Cash
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
